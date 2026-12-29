export type View = "builder" | "creator";

export interface Field {
  id: string;
  label: string;
  question: string;
  risk: string;
  /** "Before you quote" questions. Lower order is asked first. */
  must: boolean;
  order: number;
  /** A field with one answer: a different later value is a conflict. */
  single: boolean;
}

const f = (
  id: string,
  label: string,
  order: number,
  must: boolean,
  single: boolean,
  question: string,
  risk: string,
): Field => ({ id, label, order, must, single, question, risk });

const shared = {
  goal: f("goal", "Goal", 2, true, false, "What should this achieve, and what should people do after seeing it?", "Rebuilding work that misses the point"),
  audience: f("audience", "Audience", 7, false, false, "Who is it for?", "Wrong tone and layout"),
  deadline: f("deadline", "Deadline", 3, true, true, "What exact date do you need it by?", "A missed deadline"),
  budget: f("budget", "Budget", 6, false, true, "What budget have you set aside?", "Time and money"),
  done: f("done", "Definition of done", 5, true, false, "What must be true for you to call this finished, and who approves it?", "Endless changes and waiting"),
  responsibilities: f("responsibilities", "Responsibilities", 8, false, false, "Who is responsible for what on your side and ours?", "Slow replies and stalled work"),
  revisions: f("revisions", "Revision limit", 9, false, true, "How many revision rounds are included?", "Extra work for the same pay"),
  payment: f("payment", "Payment terms", 10, false, true, "When is payment due, and is there an advance?", "Late or missing payment"),
  style: f("style", "Style", 11, false, false, "Can you share examples of the look you have in mind?", "Rework on design"),
};

export const FIELDS: Record<View, Field[]> = {
  builder: [
    f("deliverable", "Deliverable", 0, true, false, "What exactly should we build?", "Building the wrong thing"),
    shared.goal,
    f("pages", "Pages", 1, true, true, "Which pages do you need?", "Rebuilding the structure"),
    f("features", "Features", 1.5, true, false, "What must visitors be able to do on the site?", "Rebuilding and extra cost"),
    f("content", "Content and files", 4, true, false, "Who provides the text and images, and by when?", "A missed deadline"),
    shared.deadline,
    shared.done,
    shared.audience,
    shared.budget,
    shared.responsibilities,
    shared.style,
    f("technical", "Technical needs", 12, false, false, "Which devices, hosting and updates do you need, and who maintains it?", "Broken display or a site nobody can edit"),
    shared.revisions,
    shared.payment,
  ],
  creator: [
    f("deliverable", "Deliverables", 0, true, false, "What exactly should we deliver, and how many of each?", "Making the wrong thing"),
    f("product", "Product", 1, true, false, "Which product or service is this about?", "Content about the wrong thing"),
    f("message", "Message and angle", 1.5, true, false, "What is the one message or angle you want?", "Reshoots"),
    shared.goal,
    shared.audience,
    f("content", "Assets", 4, true, false, "Which samples, references or brand notes will you send, and by when?", "A missed deadline"),
    shared.deadline,
    shared.done,
    shared.budget,
    shared.responsibilities,
    shared.style,
    f("usage", "Usage rights", 8.5, false, false, "Where will the content be used, and for how long?", "Rights and cash"),
    shared.revisions,
    shared.payment,
  ],
};
