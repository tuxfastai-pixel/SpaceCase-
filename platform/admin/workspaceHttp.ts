import {z,ZodError} from "zod";
import {readServerEnvironment} from "../config/env";
import {resolvePeosAuthorization} from "../session/peosAuthorization";
import {PeosSessionResolver} from "../session/peosSessionResolver";
import {canEditSchoolSetup} from "./schoolSetupAccess";
import {peosPreviewHeaders} from "../peos/previewHeaders";
import {sameOrigin,setupSchoolDirectory} from "./peosProxy";
import {getDatabasePool} from "../db/pool";
import {configureWorkspace,readWorkspace,workspaceSchema} from "../../domains/workspace/service";
const id=z.string().uuid().transform(v=>v.toLowerCase());
const directorySchema=z.object({classes:z.array(z.object({id}))});
const dependencies = {
  getPeosBase: () => readServerEnvironment().PEOS_BASE_URL,
  resolveSession: async (base:string, request:Request):Promise<{personId:string}|null> =>
    new PeosSessionResolver(base).resolve(request),
  schoolDirectory: setupSchoolDirectory,
  sameOrigin,
};
export async function workspaceRequest(request:Request,schoolId:string,overrides:Partial<typeof dependencies>={}){
  const deps = {...dependencies,...overrides};
  const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"cache-control":"no-store"}});
  try{
    const peosBase=deps.getPeosBase();
    if(request.method!=="GET"&&!deps.sameOrigin(request))return reply({error:"FORBIDDEN"},403);
    const authorization=resolvePeosAuthorization(request);
    if(!authorization)return reply({error:"UNAUTHENTICATED"},401);
    if(!peosBase)return reply({error:"PEOS_UNAVAILABLE"},503);
    schoolId=id.parse(schoolId);
    const session=await deps.resolveSession(peosBase,request);
    if(!session)return reply({error:"UNAUTHENTICATED"},401);
    if(request.method!=="GET"&&!canEditSchoolSetup(await deps.schoolDirectory(request,authorization),schoolId))return reply({error:"SCHOOL_PRINCIPAL_REQUIRED"},403);
    const deploymentToken=process.env.VERCEL_ENV==="preview"?request.headers.get("x-vercel-oidc-token"):null;
    // Get class IDs from the authority, never from the submitted setup form.
    const response=await fetch(new URL(`/v1/admin/schools/${schoolId}/classes`,peosBase),{headers:{authorization,...peosPreviewHeaders(deploymentToken)},cache:"no-store",signal:AbortSignal.timeout(10_000)});
    if(response.status===401||response.status===403)return reply({error:"SCHOOL_ADMIN_REQUIRED"},response.status);
    if(!response.ok)return reply({error:"PEOS_UNAVAILABLE"},503);
    const directory=directorySchema.parse(await response.json());
    const pool=getDatabasePool();
    if(request.method==="GET")return reply(await readWorkspace(pool,schoolId));
    const input=workspaceSchema.parse(await request.json().catch(()=>null));
    return reply(await configureWorkspace(pool,session.personId,schoolId,directory.classes.map(c=>c.id),input));
  }catch(error){
    if(error instanceof ZodError)return reply({error:"INVALID_INPUT"},400);
    return reply({error:"WORKSPACE_STORAGE_UNAVAILABLE"},503);
  }
}
