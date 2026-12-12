/** Family pages retain their family view; staff/shared pages resolve current authority. */
export function homeDestination(path:string):string{
 return ['/parent','/family'].some(area=>path===area||path.startsWith(`${area}/`))?'/parent':'/dashboard';
}
