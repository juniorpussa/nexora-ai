// Launch ceiling: conservative planning, not an FX quote or tax determination.
// One 10 s new commercial uses 4 credits, one 10 s reuse costs 3.
// Include the worst per-credit case: $0.46 for reused-voice base + $0.06
// operational reserve, divided by three, rounded UP to $0.174.
export const ECONOMICS=Object.freeze({
  maxCostUsd:0.60, reserveUsd:0.06, fullCredits:4, reusedCredits:3,
  reusedVideoCapUsd:0.46, usdPerCreditMills:174,
  marginBps:2000, paymentFxTaxReserveBps:1600,
  // Stress assumptions, not spot rates. Raise the floor if actual costs/FX exceed them.
  currencies:Object.freeze({
    brl:Object.freeze({fxMilli:6000,fixedFeeCents:39}),
    usd:Object.freeze({fxMilli:1000,fixedFeeCents:10}),
    eur:Object.freeze({fxMilli:950,fixedFeeCents:10})
  }),
});
export const LAUNCH_PRICES=Object.freeze({
  brl:Object.freeze({inicial_60:10590,criador_180:29990,escala_450:73990}),
  usd:Object.freeze({inicial_60:1990,criador_180:5490,escala_450:12990}),
  eur:Object.freeze({inicial_60:1990,criador_180:5490,escala_450:12990}),
});
export function minimumPackCents(credits,currency){
  const c=ECONOMICS.currencies[currency];
  if(!Number.isSafeInteger(credits)||credits<1||!c)throw Error("Pacote/moeda inválido.");
  const perCreditCents=ECONOMICS.usdPerCreditMills*c.fxMilli/10000;
  const remainder=1-(ECONOMICS.paymentFxTaxReserveBps+ECONOMICS.marginBps)/10000;
  return Math.ceil((credits*perCreditCents+c.fixedFeeCents)/remainder);
}
export function modeledMargin(credits,currency,cents){
  const c=ECONOMICS.currencies[currency];
  if(!Number.isSafeInteger(cents)||cents<=0)throw Error("Preço inválido.");
  return 1-ECONOMICS.paymentFxTaxReserveBps/10000-(credits*ECONOMICS.usdPerCreditMills*c.fxMilli/10000+c.fixedFeeCents)/cents;
}
