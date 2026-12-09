import {emptyChild,type FamilyDraft} from '../../../domains/family/contracts';
/** Append a private intake child without rewriting existing people or their references. */
export function appendFamilyChild(profile:FamilyDraft){
 if(profile.children.length>=5)return null;
 const child=emptyChild();
 return {profile:{...profile,children:[...profile.children,child]},childId:child.id};
}
