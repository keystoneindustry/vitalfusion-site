"""Builds the 2 "book your strategy call" reminders for the video funnel: 1 hour after someone finishes the
application without booking, then 1 day after that.
Run: python3 docs/email-templates/book-call/build.py  → writes book-call-<n>.html + subjects.json next to this file.
The live copies are Resend templates "Book call 1/2" (aliases book-call-1, book-call-2) used by the automation
"Book your call (1 hour, then 1 day)" on `strategy_call.invited`; `strategy_call.booked` stops it."""
import json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "blueprint"))
import build as bp  # same look as the Blueprint emails

BOOK = "https://cal.com/tyler-kendrick-rb0c8a/strategy-session"
p, B, I, HI = bp.p, bp.B, bp.I, bp.HI


def button(label):
    return bp.button(label, BOOK)


def wrap(body):
    out = bp.wrap(body)
    old = "You're getting this because you asked for The Shredded in 90 Blueprint at vitalfusioncoaching.com."
    assert old in out
    return out.replace(old, "You're getting this because you applied for coaching at vitalfusioncoaching.com.")


EMAILS = [
    ("📅 You qualified. Pick a time for your call", "".join([
        HI,
        p("Your application came through, and you qualified for a free strategy session.", 6),
        p(B("But you haven't picked a time yet.")),
        p("It's a 45-minute call with me on Google Meet. We'll go over your goals, your schedule and what's gotten in your way."),
        p("You'll leave with a system you can start using right away, whether we work together or not."),
        button("Book my strategy session"),
        p("If none of the times work for you, hit reply and tell me what does."),
    ])),
    ("⏰ Still want your strategy session?", "".join([
        HI,
        p("Yesterday you applied for 1:1 coaching and qualified for a free strategy session.", 6),
        p(B("Your call still isn't booked.")),
        p("The call doesn't commit you to anything.", 6),
        p("We look at where you are, where you want to be, and whether coaching is actually the right fit."),
        button("Pick a time"),
        p(f"If now isn't the right time, that's okay. {B('Hit reply and tell me what’s holding you back.')} I read every reply."),
    ])),
]

if __name__ == "__main__":
    subjects = {}
    for n, (subject, body) in enumerate(EMAILS, 1):
        with open(os.path.join(HERE, f"book-call-{n}.html"), "w") as f:
            f.write(wrap(body))
        subjects[f"book-call-{n}"] = subject
    with open(os.path.join(HERE, "subjects.json"), "w") as f:
        json.dump(subjects, f, indent=2, ensure_ascii=False)
    print("wrote", len(EMAILS), "emails")
