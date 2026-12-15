"""Builds the 5 follow-up emails for the Physique Audit (day 2, 4, 7, 10, 14).
Run: python3 docs/email-templates/audit/build.py  → writes audit-<n>.html, subjects.json and variables.json next to this file.
The live copies are Resend templates "Physique Audit <n> – ..." used by the automation on `physique_audit.completed`.
The {{{VARIABLES}}} are filled from the event the website sends (sequencePayload in lib/audit.ts), so each
email talks about that person's own bottleneck."""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = "https://vitalfusioncoaching.com"
HOME = f"{SITE}/?source=physique-audit-email"  # "See how 1:1 coaching works" buttons (emails 1 to 3)
APPLY = f"{SITE}/apply?source=physique-audit-email"  # "Apply for 1:1 coaching" buttons go straight to the application
GRAPH = f"{SITE}/images/email/charlie-graph.jpg"
FONT = "font-family:Arial, Helvetica, sans-serif;font-size:16px;line-height:24px;color:#1f2328;"


def p(t, mb=16):
    return f'<p style="margin-top:0;margin-bottom:{mb}px;{FONT}">{t}</p>'


def button(label, href=None):
    href = href or (APPLY if label.startswith("Apply") else HOME)
    return f'''<table cellpadding="0" cellspacing="0" border="0" style="margin-bottom:20px;"><tr><td bgcolor="#5a8bb3" style="background-color:#5a8bb3;border-radius:10px;">
<a href="{href}" style="display:inline-block;padding-top:14px;padding-bottom:14px;padding-left:24px;padding-right:24px;font-family:Arial, Helvetica, sans-serif;font-size:16px;line-height:20px;font-weight:bold;color:#ffffff;text-decoration:none;">{label} &rarr;</a>
</td></tr></table>'''


def callout(label, title, text=""):
    body = f'<p style="margin-top:0;margin-bottom:0;font-family:Arial, Helvetica, sans-serif;font-size:15px;line-height:23px;color:#1f2328;">{text}</p>' if text else ""
    mb = 8 if text else 0
    return f'''<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:18px;"><tr><td bgcolor="#fbf6e9" style="background-color:#fbf6e9;border-left:4px solid #d9a53a;border-radius:8px;padding-top:14px;padding-bottom:14px;padding-left:16px;padding-right:16px;">
<p style="margin-top:0;margin-bottom:4px;font-family:Arial, Helvetica, sans-serif;font-size:12px;line-height:16px;letter-spacing:1.5px;color:#8a6a1c;font-weight:bold;">{label}</p>
<p style="margin-top:0;margin-bottom:{mb}px;font-family:Arial, Helvetica, sans-serif;font-size:19px;line-height:25px;color:#1f2328;font-weight:bold;">{title}</p>
{body}
</td></tr></table>'''


def graph():
    return f'''<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:16px;"><tr><td align="center" bgcolor="#f4f5f7" style="background-color:#f4f5f7;border-radius:10px;padding-top:16px;padding-bottom:12px;padding-left:16px;padding-right:16px;">
<img src="{GRAPH}" width="260" height="365" alt="Charlie's weigh-ins: up and down day to day, 16 lbs down over 8 weeks" border="0" style="display:block;width:260px;height:365px;border-radius:8px;">
<p style="margin-top:10px;margin-bottom:0;font-family:Arial, Helvetica, sans-serif;font-size:13px;line-height:18px;color:#5b6370;">Charlie G.'s weigh-ins. Up and down plenty of days, 16 lbs down in 8 weeks.</p>
</td></tr></table>'''


def photos():
    cells = "".join(
        f'''<td align="center" width="33%" style="padding-left:4px;padding-right:4px;"><img src="{SITE}/images/email/{f}.jpg" width="150" height="188" alt="Tyler: {label}" border="0" style="display:block;width:100%;max-width:150px;height:auto;border-radius:8px;">
<p style="margin-top:6px;margin-bottom:0;font-family:Arial, Helvetica, sans-serif;font-size:12px;line-height:16px;color:#5b6370;font-weight:bold;">{label}</p></td>'''
        for f, label in [("tyler-skinny", "Skinny"), ("tyler-205", "205 lb"), ("tyler-now", "Now, 190 lb")]
    )
    return f'<table cellpadding="0" cellspacing="0" border="0" width="100%" style="margin-bottom:18px;"><tr>{cells}</tr></table>'


def bullets(items):
    return "".join(f'<p style="margin-top:0;margin-bottom:8px;{FONT}">&bull; {t}</p>' for t in items) + '<div style="height:8px;line-height:8px;font-size:8px;">&nbsp;</div>'


def small(t):
    return f'<p style="margin-top:0;margin-bottom:16px;font-family:Arial, Helvetica, sans-serif;font-size:13px;line-height:20px;color:#8d939e;">{t}</p>'


def wrap(body):
    return f'''<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<title>Vital Fusion Coaching</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f5f7;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f5f7" style="background-color:#f4f5f7;">
<tr><td align="center" style="padding-top:24px;padding-bottom:24px;padding-left:12px;padding-right:12px;">
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td bgcolor="#ffffff" style="background-color:#ffffff;border-radius:12px;padding-top:28px;padding-bottom:28px;padding-left:24px;padding-right:24px;">
{body}
{p("Tyler", 0)}
</td></tr>
<tr><td align="center" style="padding-top:16px;padding-bottom:0;padding-left:12px;padding-right:12px;">
<p style="margin-top:0;margin-bottom:0;font-family:Arial, Helvetica, sans-serif;font-size:12px;line-height:18px;color:#8d939e;">Vital Fusion Coaching &middot; 1802 Charolais Court, Bel Air, MD 21015<br>You're getting this because you took the Physique Audit at vitalfusioncoaching.com.<br><a href="{{{{{{RESEND_UNSUBSCRIBE_URL}}}}}}" style="color:#8d939e;text-decoration:underline;">Unsubscribe</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>'''


V = lambda k: "{{{" + k + "}}}"
HI = p(f"Hi {V('NAME')},")
B = lambda t: f"<strong>{t}</strong>"
I = lambda t: f"<em>{t}</em>"
U = lambda t: f'<span style="text-decoration:underline;">{t}</span>'

# Used when a value is missing, so an email can never fail to send or show a blank.
FALLBACKS = {
    "NAME": "there",
    "SCORE": "your score",
    "BOTTLENECK": "The one thing holding your physique back",
    "WHY": "It's the one area costing you the most progress right now.",
    "FIX_1": "Lift 3 days this week and write down every weight and rep.",
    "FIX_2": "Hit your protein target every day.",
    "FIX_3": "Keep your weekends close to your weekdays.",
    "FIRST_STEP": "Pick the first fix from your results and do only that for the next 7 days.",
    "MISTAKE_1": "The mistake: trying to fix everything at once.",
    "MISTAKE_2": "New diet, new program, more cardio, all on the same Monday. It lasts about two weeks.",
    "MISTAKE_3": "The guys who change how they look fix one thing, make it automatic, then move to the next.",
    "COACHING": "I'd build your training and nutrition around your results and adjust it every week.",
}

EMAILS = [
    ("🔎 Your #1 bottleneck (and the first fix)", "Bottleneck + first fix (day 2)", "".join([
        HI,
        p(f"Two days ago you took the Physique Audit and scored {B(V('SCORE') + ' out of 100')}.", 6),
        p("Here's the one thing I'd fix first:"),
        callout("YOUR #1 BOTTLENECK", V("BOTTLENECK"), V("WHY")),
        p(B("Your first move:"), 6),
        p(V("FIX_1")),
        p(V("FIRST_STEP")),
        p("Don't touch anything else yet.", 6),
        p(f"Most guys try to fix their training, their diet and their sleep in the same week. {B('That’s why it never sticks.')}"),
        p(f"One thing. Seven days. {U('Then we add the next.')}"),
        p(f"Hit reply and tell me: {I('did you start yet?')} I read every reply."),
        button("See how 1:1 coaching works"),
    ])),
    ("❌ The mistake behind your bottleneck", "The mistake (day 4)", "".join([
        HI,
        p("Your audit said your biggest bottleneck is:", 6),
        p(B(V("BOTTLENECK"))),
        p("Almost every guy with that result is making the same mistake."),
        p(B(V("MISTAKE_1"))),
        p(V("MISTAKE_2")),
        p(V("MISTAKE_3")),
        p(B("Here's the rest of your fix for this week:"), 8),
        bullets([V("FIX_2"), V("FIX_3")]),
        p("None of this is complicated.", 6),
        p(f"The hard part is doing it {U('every week')}, when work is busy and nobody's checking."),
        p(f"{B('That’s what I do for my clients.')} I build the plan, and I check that it's getting done."),
        button("See how 1:1 coaching works"),
    ])),
    ("📸 I've been skinny. I've been fluffy.", "Tyler's story (day 7)", "".join([
        HI,
        p("Quick story, because your audit results probably look a lot like mine used to."),
        photos(),
        p("I was the skinny guy who couldn't put on size.", 6),
        p("Then I swung the other way and ended up at 205 pounds and fluffy.", 6),
        p(f"Now I'm a lean 190, and I got there {B('while working a full-time job in sales.')}"),
        p("I didn't find a secret program.", 6),
        p(f"I stopped guessing. {B('I found what was actually holding me back, and I fixed it. One thing at a time.')}"),
        p("Your audit already found yours:", 6),
        p(B(V("BOTTLENECK"))),
        p("So you're ahead of where I was. I spent a long time working hard on the wrong things."),
        p(f"If you want help fixing it faster than I did, {B('that’s what my coaching is.')}"),
        button("See how 1:1 coaching works"),
    ])),
    ("📉 What 8 weeks with a real plan looks like", "Charlie + coaching (day 10)", "".join([
        HI,
        p("By now you know your bottleneck:", 6),
        p(B(V("BOTTLENECK"))),
        p("Knowing it is step one. Here's what happens when someone actually fixes theirs."),
        p(f"Charlie lost {B('16 lbs in 8 weeks.')} No extreme diet. He still ate foods he loves."),
        graph(),
        p("Look at the graph. It's not a straight line.", 6),
        p(f"He had plenty of days where the scale went up. {B('He just never had to guess what to do next.')}"),
        p("If we worked together, here's where I'd start with you:", 6),
        p(I(V("COACHING"))),
        p("Every client gets:", 8),
        bullets([
            "A training plan built for your schedule and your gym",
            "A nutrition plan built around foods you like",
            "A 1:1 check-in with me every week",
            "Messages with me anytime you're stuck",
        ]),
        button("Apply for 1:1 coaching"),
        small("Individual results vary."),
    ])),
    ("📅 Two weeks since your audit", "Check-in + apply (day 14)", "".join([
        HI,
        p("It's been two weeks since your Physique Audit.", 6),
        p(B("Be straight with yourself: is your bottleneck fixed?")),
        p(f"You scored {V('SCORE')} out of 100, and the thing holding you back was:", 6),
        p(B(V("BOTTLENECK"))),
        p("If you've been working on it, keep going. You're on the right track."),
        p("If nothing has changed, you're not the only one.", 6),
        p(I("And it's not because you don't know what to do. The audit told you.")),
        p(B("What's missing is:"), 8),
        bullets([
            f"{B('A plan built around you:')} your schedule, your gym and the foods you like",
            f"{B('Someone checking in every week,')} so a missed day doesn't turn into a missed month",
            f"{B('Changes when life gets in the way,')} instead of starting over",
        ]),
        p(B("The time will pass either way.")),
        p(f"90 days from now you could be {U('leaner, more muscular and done with the skinny fat look.')}", 6),
        p(f"Or you could take the audit again {I('and get the same score.')}"),
        p(f"{B('If you want help doing this for real, apply below.')} It takes about 60 seconds, and I review every application myself."),
        button("Apply for 1:1 coaching"),
        p("This is the last email I'll send you about your audit. You can always just hit reply."),
    ])),
]

if __name__ == "__main__":
    subjects, variables = {}, {}
    for i, (subject, label, body) in enumerate(EMAILS, start=1):
        html = wrap(body)
        open(os.path.join(HERE, f"audit-{i}.html"), "w").write(html)
        subjects[f"audit-{i}"] = {"subject": subject, "name": f"Physique Audit {i} – {label}"}
        variables[f"audit-{i}"] = {k: FALLBACKS[k] for k in FALLBACKS if "{{{" + k + "}}}" in html}
    json.dump(subjects, open(os.path.join(HERE, "subjects.json"), "w"), indent=2, ensure_ascii=False)
    json.dump(variables, open(os.path.join(HERE, "variables.json"), "w"), indent=2, ensure_ascii=False)
