// A step's words and demo for the input in use; touch falls back to the mouse version
export const textOf = (step, touch) => (step.bubble ? (touch && step.bubble.touch) || step.bubble.text : '');
export const actOf = (step, touch) => (touch && step.touchAct) || step.act || '';
export const noteOf = (step, touch) => (step.note && !(touch && step.note.mouseOnly) ? step.note : null);
export const demoOf = (step, touch) => (touch && step.touchDemo) || step.demo || null;
