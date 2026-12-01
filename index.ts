import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods":"POST, OPTIONS" };
Deno.serve(async (req) => {
  if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
  try {
    const url=Deno.env.get("SUPABASE_URL")!, anon=Deno.env.get("SUPABASE_ANON_KEY")!, service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const auth=req.headers.get("Authorization")||"";
    const caller=createClient(url,anon,{global:{headers:{Authorization:auth}}});
    const {data:{user},error:ue}=await caller.auth.getUser();
    if(ue||!user) throw new Error("Non autorisé");
    const admin=createClient(url,service);
    const {data:me}=await admin.from("profiles").select("role").eq("id",user.id).single();
    if(me?.role!=="admin") throw new Error("Réservé à l'administrateur");
    const {user_id,status}=await req.json();
    if(!user_id||!["active","suspended","dismissed"].includes(status)) throw new Error("Demande invalide");
    const {error}=await admin.from("profiles").update({status}).eq("id",user_id).neq("role","admin");
    if(error) throw error;
    return Response.json({ok:true},{headers:cors});
  } catch(e) { return Response.json({error:e.message},{status:400,headers:cors}); }
});