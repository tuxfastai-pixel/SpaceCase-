import {type PhotoEdits} from './photoPreparation';

export type CropEdge='left'|'right'|'top'|'bottom';
export type CropBounds=Pick<PhotoEdits,CropEdge>;
export type CropHandle=CropEdge|'topLeft'|'topRight'|'bottomLeft'|'bottomRight';
export type CropSize={width:number;height:number};

const corners={
 topLeft:['top','left'],topRight:['top','right'],
 bottomLeft:['bottom','left'],bottomRight:['bottom','right'],
} as const;
const screenEdges=['left','right','top','bottom'] as const;
const sourceEdges=[
 ['left','right','top','bottom'],
 ['bottom','top','left','right'],
 ['right','left','bottom','top'],
 ['top','bottom','right','left'],
] as const;
const opposite={left:'right',right:'left',top:'bottom',bottom:'top'} as const;

export function cropScreenBounds(edits:PhotoEdits):CropBounds{
 const [left,right,top,bottom]=sourceEdges[edits.turns];
 return {left:edits[left],right:edits[right],top:edits[top],bottom:edits[bottom]};
}

function maxTrim(axis:number,other:number){
 // Use the same integer pixel rounding as the actual image export.
 const pixels=Math.round(axis*other/100);
 if(axis-pixels<=100)return 0;
 let lo=0,hi=999;
 while(lo<hi){
  const middle=Math.ceil((lo+hi)/2);
  if(axis-pixels-Math.round(axis*middle/1000)>=100)lo=middle;
  else hi=middle-1;
 }
 return lo/10;
}

export function moveCropHandle(edits:PhotoEdits,handle:CropHandle,dx:number,dy:number,size:CropSize):PhotoEdits{
 const mapped=sourceEdges[edits.turns];
 const edges=handle in corners?corners[handle as keyof typeof corners]:[handle as CropEdge];
 const result={...edits};
 for(const edge of edges){
  const source=mapped[screenEdges.indexOf(edge)];
  const axis=source==='left'||source==='right'?size.width:size.height;
  const delta={left:dx,right:-dx,top:dy,bottom:-dy}[edge];
  result[source]=Math.max(0,Math.min(maxTrim(axis,edits[opposite[source]]),Math.round((edits[source]+delta)*10)/10));
 }
 return result;
}

export function cropKeyDelta(key:string,largeStep:boolean){
 const step=largeStep?5:1;
 switch(key){
  case 'ArrowLeft':return {x:-step,y:0};
  case 'ArrowRight':return {x:step,y:0};
  case 'ArrowUp':return {x:0,y:-step};
  case 'ArrowDown':return {x:0,y:step};
  default:return null;
 }
}
