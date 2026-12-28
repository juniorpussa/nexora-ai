-- NEXORA: correct legacy 5-parameter debit RPC used by the generation API.
-- Applied manually to production on 2026-12-28; reversible DB smoke test
-- confirmed ledger insertion and rejection of a repeated reference.
-- Existing balances and historical records intentionally remain unchanged.
-- Preserve the signature, result type, and legacy remaining_credits key.
-- Function EXECUTE privileges are unchanged; audit separately.
BEGIN;

CREATE OR REPLACE FUNCTION public.deduct_credits(
    p_amount integer,
    p_description text,
    p_reference_id text,
    p_task text,
    p_user_id uuid
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE
    v_balance integer;
BEGIN
    IF p_amount IS NULL OR p_amount <= 0
       OR p_user_id IS NULL THEN
        RETURN json_build_object(
            'ok', false,
            'error', 'Débito inválido'
        );
    END IF;

    SELECT credits INTO v_balance
    FROM public.profiles
    WHERE id = p_user_id
    FOR UPDATE;

    IF NOT FOUND OR v_balance IS NULL THEN
        RETURN json_build_object(
            'ok', false,
            'error', 'Usuário não encontrado'
        );
    END IF;

    IF p_reference_id IS NOT NULL AND EXISTS (
        SELECT 1
        FROM public.credit_ledger
        WHERE user_id = p_user_id
        AND reference_id = p_reference_id
    ) THEN
        RETURN json_build_object(
            'ok', false,
            'error', 'Referência já utilizada',
            'remaining_credits', v_balance
        );
    END IF;

    IF v_balance < p_amount THEN
        RETURN json_build_object(
            'ok', false,
            'error', 'Créditos insuficientes',
            'remaining_credits', v_balance
        );
    END IF;

    UPDATE public.profiles
    SET credits = credits - p_amount,
        updated_at = now()
    WHERE id = p_user_id
    RETURNING credits INTO v_balance;

    INSERT INTO public.credit_ledger (
        user_id, delta, balance_after,
        task, description, reference_id
    )
    VALUES (
        p_user_id, -p_amount, v_balance,
        p_task, p_description, p_reference_id
    );

    RETURN json_build_object(
        'ok', true,
        'remaining_credits', v_balance,
        'new_balance', v_balance
    );
END;
$function$;

COMMIT;
