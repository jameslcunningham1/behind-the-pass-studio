"""Silverhouse Radon Action Month email. Each operator runs their own copy, from their own Gmail.

  python radon.py setup       fill in email.txt and sender.gs from config.json (again after any config or wording change)
  python radon.py preview     email a sample to yourself
  python radon.py pull        find new listings -> work/candidates.csv
  python radon.py finalize    apply the rules -> work/send.json, work/skipped.csv
  python radon.py queue       add work/send.json to the Google sheet (sends nothing)
  python radon.py go          start sending today's queued emails, one per minute
  python radon.py status      what has been sent today
  python radon.py stop        stop sending now
"""
import csv, html, json, os, re, sys, urllib.request
from datetime import date

HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.path.join(HERE, "work")
SENDER = os.path.join(HERE, "sender.json")  # {"url": web app address, "token": shared secret}
DNE = os.path.join(HERE, "do-not-email.csv")  # one column: Email
CFG = json.load(open(os.path.join(HERE, "config.json"), encoding="utf-8"))
LISTED_WITHIN_DAYS = 14
CORPORATE = r"offerpad|beycome|opendoor|mainstay|flat ?fee|invitationhomes|leadrouter\.com"
TEXT_GATEWAY = r"@(tmomail\.net|vtext\.com|txt\.att\.net|mms\.att\.net|messaging\.sprintpcs\.com)$"


def w(name):
    return os.path.join(WORK, name)


def norm(s):
    return re.sub(r"[^a-z]", "", re.sub(r"\bsaint\b", "st", str(s).lower()).replace("county", ""))


def pull():
    import pandas as pd
    from homeharvest import scrape_property
    os.makedirs(WORK, exist_ok=True)
    for f in os.listdir(WORK):  # never reuse yesterday's results
        os.remove(w(f))
    frames, failed = [], []
    for c in CFG["cities"]:
        try:
            frames.append(scrape_property(location=c, listing_type="for_sale", past_days=LISTED_WITHIN_DAYS))
        except Exception as e:
            failed.append(c)
            print("ERR", c, e, flush=True)
    frames = [f for f in frames if len(f)]
    if not frames:
        sys.exit("STOP: no listings came back for any city. Send nothing today.")
    df = pd.concat(frames, ignore_index=True).drop_duplicates(subset=["property_id"])
    counties = {(norm(c.rsplit(",", 1)[0]), c.rsplit(",", 1)[1].strip()) for c in CFG["counties"]}
    df = df[[(norm(c), s) in counties for c, s in zip(df["county"], df["state"])]]
    df = df[df["new_construction"] != True].sort_values("list_date", ascending=False)
    keep = ["full_street_line", "city", "county", "list_date", "agent_name", "agent_email", "office_name", "property_url"]
    df[keep].to_csv(w("candidates.csv"), index=False)
    print(f"resale homes listed in the last {LISTED_WITHIN_DAYS} days:", len(df), "| cities that failed:", failed or "none")


def read_rows(path):
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


def clean_email(raw):
    for e in re.split(r"[;,\s]+", str(raw).lower()):
        if re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", e) and not re.search(TEXT_GATEWAY, e):
            return e
    return ""


def first_name(name):
    name = re.sub(r"\s*(\||,).*$", "", str(name)).strip()
    name = re.sub(r"\b(llc|inc|pa)\b\.?", "", name, flags=re.I).strip()
    if not name or name.lower() == "nan" or re.fullmatch(r"(the )?\S+ (team|group)", name, re.I):
        return "there"
    f = name.split()[0]
    return f.capitalize() if f.isupper() or f.islower() else f


def to_html(text):
    """Same email with a clickable signature: a web address on its own line becomes the link for the line above it."""
    lines = []
    for line in text.split("\n"):
        t = html.escape(line)
        if line.startswith("https://") and lines:
            lines[-1] = f'<a href="{t}">{lines[-1]}</a>'
        elif re.fullmatch(r"Email: \S+@\S+", line):
            lines.append(f'Email: <a href="mailto:{t[7:]}">{t[7:]}</a>')
        else:
            lines.append(t or "<br>")
    return '<div dir="ltr">' + "".join(f"<div>{x}</div>" for x in lines) + "</div>"


def finalize():
    import pandas as pd
    if date.today().isoformat() > CFG["last_day"]:
        sys.exit("STOP: the campaign is over. Send nothing.")
    if not os.path.exists(DNE):
        sys.exit("STOP: do-not-email.csv is missing. Send nothing today.")
    d = pd.read_csv(w("candidates.csv"), dtype=str).fillna("")
    stop = {r["Email"].strip().lower() for r in read_rows(DNE)}
    stop |= {r["Email"].strip().lower() for r in read_rows(os.path.join(HERE, CFG["other_do_not_email"]))}
    stop |= {e.lower() for e in json.load(open(w("firehub_optout.json"), encoding="utf-8"))}
    done = set(call("history")["emails"])
    out, skipped, seen = [], [], set()
    for r in d.to_dict("records"):  # newest listing first
        e, why = clean_email(r["agent_email"]), ""
        if not e: why = "No email listed"
        elif not r["full_street_line"]: why = "No street address"
        elif e in stop: why = "Do not email"
        elif re.search(CORPORATE, e + " " + r["office_name"], re.I): why = "Corporate or flat-fee inbox"
        elif e in done: why = "Already in this campaign"
        elif e in seen: why = "Same agent, another listing"
        elif len(out) >= CFG["max_per_day"]: why = "Over the daily limit"
        if why:
            skipped.append({**r, "why": why})
            continue
        seen.add(e)
        text = render(r["agent_name"], r["full_street_line"])
        out.append({"to": e, "agent": r["agent_name"], "office": r["office_name"], "city": r["city"],
                    "address": r["full_street_line"], "subject": r["full_street_line"], "body": text, "html": to_html(text)})
    json.dump(out, open(w("send.json"), "w", encoding="utf-8"), indent=1)
    pd.DataFrame(skipped).to_csv(w("skipped.csv"), index=False)
    print("to send:", len(out), "| skipped:", len(skipped))
    for why in sorted({x["why"] for x in skipped}):
        print("  ", why + ":", sum(x["why"] == why for x in skipped))


def setup():
    import secrets
    need = ("name", "title", "market", "cell", "email", "mailing_address", "local_fact", "timezone", "last_day", "cities", "counties")
    missing = [k for k in need if not CFG.get(k)]
    if missing:
        sys.exit("Fill these in in config.json first: " + ", ".join(missing))
    cfg = json.load(open(SENDER)) if os.path.exists(SENDER) else {"url": "", "token": secrets.token_urlsafe(32)}
    json.dump(cfg, open(SENDER, "w"), indent=1)
    if not os.path.exists(DNE):
        open(DNE, "w", encoding="utf-8").write("Email\n")
    def fill(src, dst, extra=()):
        t = open(os.path.join(HERE, src), encoding="utf-8").read()
        for k, v in [("{{" + k.upper() + "}}", str(v)) for k, v in CFG.items() if not isinstance(v, list)] + list(extra):
            t = t.replace(k, v)
        open(os.path.join(HERE, dst), "w", encoding="utf-8").write(t)
    fill("email-template.txt", "email.txt")
    fill("sender-template.gs", "sender.gs", [("{{TOKEN}}", cfg["token"])])
    print("Wrote email.txt and sender.gs. Paste sender.gs into a new Apps Script project.")


def render(name, addr):
    body = open(os.path.join(HERE, "email.txt"), encoding="utf-8").read().strip()
    return body.replace("[First Name]", first_name(name)).replace("[Address]", addr)


def call(action):
    cfg = json.load(open(SENDER))
    if not cfg["url"]:
        sys.exit("STOP: the Google sender is not set up yet (no url in sender.json).")
    req = {"token": cfg["token"], "action": action}
    if action == "queue":
        rows = json.load(open(w("send.json"), encoding="utf-8"))
        req["rows"] = [[r[k] for k in ("agent", "to", "office", "city", "address", "subject", "body", "html")] for r in rows]
    if action == "preview":
        text = render(CFG["name"], "123 Sample St")
        req.update(subject="PREVIEW - 123 Sample St", body=text, html=to_html(text))
    r = urllib.request.Request(cfg["url"], data=json.dumps(req).encode(), headers={"Content-Type": "application/json"})
    res = json.loads(urllib.request.urlopen(r, timeout=300).read().decode())
    if not res.get("ok"):
        sys.exit("STOP: " + json.dumps(res))
    return res


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd in ("setup", "pull", "finalize"):
        {"setup": setup, "pull": pull, "finalize": finalize}[cmd]()
    elif cmd in ("preview", "queue", "go", "status", "stop"):
        print(json.dumps(call(cmd), indent=1))
    else:
        sys.exit(__doc__)
