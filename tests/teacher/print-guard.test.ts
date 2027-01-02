import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";

test("truncated learner reports warn before results and suppress native printing",()=>{
 const view=readFileSync("app/reports/ReportsClient.tsx","utf8");
 const css=readFileSync("app/reports/reports.module.css","utf8");
 const warning=view.indexOf("Narrow the date range to produce a complete printable report");
 const article=view.indexOf("aria-labelledby='report-heading'");
 assert.ok(warning>=0 && article>warning,"The visible warning must precede the report");
 assert.match(view,/report\?\.truncated\?<p className=\{styles\.printOnly\}/);
 assert.match(view,/report\.truncated\?\x60 \$\{styles\.incompleteReport\}\x60/);
 assert.match(view,/disabled=\{report\.truncated\}/);
 assert.match(css,/\.printOnly\{display:none\}/);
 assert.match(css,/@media print\{\.incompleteReport\{display:none!important\}\.printOnly\{display:block!important\}\}/);
});
