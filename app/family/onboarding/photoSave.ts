// A photo must use the revision returned by saving its child, never the old form revision.
export async function savePhotoAfterDetails<T>(saveDetails:()=>Promise<number|null>,savePhoto:(revision:number)=>Promise<T>):Promise<T|null>{
 const revision=await saveDetails();
 if(revision===null)return null;
 return savePhoto(revision);
}
