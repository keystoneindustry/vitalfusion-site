"""Builds the 2 "finish your application" emails (3 hours after starting, then 2 days later).
Run: python3 docs/email-templates/application/build.py  → writes finish-<n>.html + subjects.json next to this file.
The live copies are Resend templates "Finish application 1/2" used by the automation on `application.started`
(sent by app/api/apply/partial). RESUME_URL is the person's own /apply?resume=<id> link."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "blueprint"))
import build as bp  # same look as the Blueprint emails

SITE = "https://vitalfusioncoaching.com"
GRAPH = f"{SITE}/images/email/charlie-graph.jpg"
p, B, I, HI, small, graph = bp.p, bp.B, bp.I, bp.HI, bp.small, bp.graph


def button(label):
    return bp.button(label, "{{{RESUME_URL}}}")


def wrap(body):
    return bp.wrap(body).replace(
        "You're getting this because you asked for The Busy Professional Blueprint at vitalfusioncoaching.com.",
        "You're getting this because you started a coaching application at vitalfusioncoaching.com.",
    )


EMAILS = [
    ("📝 You didn't finish your application", "".join([
        HI,
        p("You started your coaching application earlier, but didn't finish it."),
        p("No big deal. Work gets busy, your phone buzzes, life happens."),
        p(f"{B('Your answers are saved.')} It takes about a minute to finish, and you'll pick up right where you left off."),
        button("Finish my application"),
        p("Once it's in, I'll look it over myself. If it looks like a fit, I'll reach out to set up a quick call."),
    ])),
    ("🤔 Still thinking about it?", "".join([
        HI,
        p("A couple of days ago you started your application for 1:1 coaching.", 6),
        p(B("It's still sitting there, about a minute from done.")),
        p("Maybe you're wondering if coaching will actually work with your schedule.", 6),
        p(I("Long days, work dinners, not much time left over.")),
        p(f"{B('That’s exactly who I work with.')} I work a full-time job in sales myself, so I build every plan around a real work week."),
        p(f"My client Charlie had a packed schedule too. He lost {B('16 lbs in 8 weeks')}, without extreme dieting."),
        graph(),
        p("Applying doesn't commit you to anything. It just lets me see if we're a good fit."),
        button("Finish my application"),
        p("If now isn't the right time, that's okay. Hit reply and tell me what's holding you back. I read every reply."),
        small("Individual results vary."),
    ])),
]

if __name__ == "__main__":
    subjects = {}
    for n, (subject, body) in enumerate(EMAILS, 1):
        with open(os.path.join(HERE, f"finish-{n}.html"), "w") as f:
            f.write(wrap(body))
        subjects[f"finish-{n}"] = subject
    with open(os.path.join(HERE, "subjects.json"), "w") as f:
        json.dump(subjects, f, indent=2, ensure_ascii=False)
    print("wrote", len(EMAILS), "emails")
