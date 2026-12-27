import { LAUNCH_PRICES } from "../_shared/launch-economics.js";
// Temporary commercial-launch hold: existing payment callbacks are not changed.
// Do not create a new Stripe session on the old, loss-making catalogue.
// Replace with the tested regional checkout only together with its homologated webhook.
function json(payload,status=200){
  return new Response(JSON.stringify(payload),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
}
export async function onRequestGet(){
  return json({available:false,plans:[],launchPrices:LAUNCH_PRICES,status:"regional_checkout_pending"});
}
export async function onRequestPost(){
  return json({error:"Recargas em homologação dos novos preços. Nenhuma cobrança iniciada."},503);
}
