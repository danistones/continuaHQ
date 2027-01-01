export function integrateReview(app, replaceOnce, section) {
  const swap = (before, after) => {
    app = replaceOnce(app, before, after);
  };
  const block = (start, end, value) => {
    app = section(app, start, end, value);
  };
  block("const Wr = [", "function qr(", "const Vt=3;\n");
  block("function Ps({ step: e, profile: s })", "function Dc(", "");
  swap(
    "function Yc(",
    `
    const {Review:Bc,ReviewTasks,useReview,useReviewRoute,StudentShell}=createReview({
      React:u,Icon:G,Button:B,Personal:qr,Tasks:Lr,SchoolMark:zn,Meter:Hc,schoolsFor:Et,partnerFor:Ks,usePackage:Gc,
      Brand:Os,
      arrivalFacts(profile){
        const draft=profile.draft;
        const tasks=Jt(profile);
        return {
          name:draft.preferredFirstName?.trim() || draft.firstName?.trim(),
          programs:He(draft,profile.programRules),
          files:profile.documents.filter(row=>row.file).length,
          tasks:tasks.length + (Co(qn(profile).files)?0:1),
          nextTask:tasks[0] ?? {target:"overlap"}
        };
      },
      buildModel(profile){
        const {draft:data,documents:rows,requests,coverage,programRules:rules,evidenceByProgram}=profile;
        const checks=Ti(data,rows,rules,evidenceByProgram);
        const workflow=Vc({data,rows,requests,coverage,rules,checks,visited:data.documentSteps??[]});
        return {workflow,checks,tasks:Jt({...profile,checks})};
      }
    });
    function Yc(`,
  );
  swap("  In = (e) =>", '  In = (e) => e==="review"?"Review and finish":');
  swap(
    "    k = i ? ld(i) : void 0,",
    `
    route=useReviewRoute(r,i?ld(i):undefined),
    k=route.step,`,
  );
  swap(
    `    : n.jsx("main", {
        "aria-label": "Student",`,
    `    : n.jsx(StudentShell, {
        route,profile:i,portal:k==="home",
        "aria-label": "Student",`,
  );
  swap(
    '    className: "setup-summary",\n    children: [\n      n.jsx(u.Suspense, {',
    '    className: "setup-summary student-portal", tabIndex:-1, "aria-label":"Student portal",\n    children: [\n      n.jsx(u.Suspense, {',
  );
  swap(
    '"data-system": Qe.some((w) => w === k) ? "auton" : void 0,',
    '"data-system": k==="home" || Qe.some((w) => w === k) ? "auton" : void 0,',
  );
  swap(
    "taskTarget: g,\n                  account: r,",
    "route,taskTarget: g,\n                  account: r,",
  );
  swap(
    "function hd({\n  taskTarget: e,",
    "function hd({route,\n  taskTarget: e,",
  );
  swap(
    '    [_, f] = u.useState(0),\n    p = i === "review" && !c && _ < Vt,',
    `
    review=useReview(i==="review"?r:null,s),
    _=review.count,
    p=i==="review"&&!c&&_<Vt,`,
  );
  swap(
    "  function ae(L) {\n    if (L !==",
    `
    function openReviewStep(to,target){
      he(async()=>{
        e.current=target;
        try {await route.open(to,()=>X(z.current,"back",to))}
        catch(error){e.current=undefined;throw error}
      });
    }
    const needPathway=i==="colleges" && (ko(O.schools,O.pathways)||vo(O.schools,O.pathways).length>0);
    function ae(L){
      if(L==="finish" && (Pe || !review.ready))return;
      if(L==="back" && i==="review")return openReviewStep("documents");
      if(L==="back" && route.editing)L="next";
      if (L !==`,
  );
  swap(
    '  if (\n            (L !== "exit"\n              ? await X(z.current, L)',
    `  if(L==="next" && route.editing){
            if (Pe) return;
            return route.resume(needPathway,intent=>X(z.current,intent));
          }
          if(L==="finish")return route.finish(()=>X(z.current,"finish"));
          if (
            (L !== "exit"
              ? await X(z.current, L)`,
  );
  swap(
    'finish: "Complete",\n      next: "Continue",',
    'finish: "Finish onboarding",\n      next: route.editing ? needPathway ? "Choose pathways" : "Save & return to review" : "Continue",',
  );
  swap(
    'Q && n.jsx("div", { className: "package-meter", ref: h }),',
    `i==="review"&&n.jsx(ReviewTasks,{review,open:openReviewStep}),
                      Q && n.jsx("div", { className: "package-meter", ref: h }),`,
  );
  block(
    "                            ? n.jsx(Bc, {\n                                confirmed: _,",
    '                            : i === "personal-information"',
    `                            ? n.jsx(Bc,{profile:r,review,blocked:_e.length>0,open:openReviewStep})
`,
  );
  block(
    '                      !ue &&\n                        !Ne &&\n                        _e.length > 0 &&\n                        i === "review" &&',
    '                    ],\n                  }),\n                  i === "colleges"',
    "",
  );
  swap(
    "                            : K === 0\n                              ? oe",
    "                            : route.editing ? null : K === 0\n                              ? oe",
  );
  swap(
    "                                      taskTarget: e,\n                                      editing: c,",
    "                                      taskTarget: e,returning:route.editing,\n                                      editing: c,",
  );
  swap(
    '    S = x\n      ? p\n        ? "Save changes"',
    '    S = x\n      ? s.returning ? "Return to review" : p\n        ? "Save changes"',
  );
  swap(
    'children: !k && p ? "Cancel" : "Back",',
    'children: !k && p ? "Cancel" : "Back", style:!k&&s.returning?{display:"none"}:undefined,',
  );
  swap(
    '              p &&\n                !x &&\n                n.jsx(B, {\n                  variant: "ghost",',
    `              (p||s.returning) &&
                !x &&
                n.jsx(B, {
                  disabled:s.returning&&(!b||I),
                  variant: "ghost",`,
  );
  swap(
    '                  onClick: s.finish,\n                  children: "Save changes",',
    '                  onClick: s.finish,\n                  children: s.returning?"Return to review":"Save changes",',
  );
  // Keep the two recovery actions on the same return path.
  swap(
    '                                  he(() =>\n                                    X(\n                                      z.current,\n                                      "back",\n                                      i === "review" ? "pathways" : void 0,\n                                    ),\n                                  );',
    '                                  i==="review"?openReviewStep("pathways"):he(()=>X(z.current,"back"));',
  );
  swap(
    ': void he(() =>\n                                          X(\n                                            z.current,\n                                            "back",\n                                            "personal-information",\n                                          ),\n                                        ),',
    ': i==="review"? openReviewStep("personal-information"):void he(()=>X(z.current,"back","personal-information")),',
  );
  return 'import {createReview} from "./science-package.js";\n' + app;
}
