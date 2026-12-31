#!/usr/bin/env python3
"""Generate the voice clips for games/number-whales with edge-tts.

  .venv/bin/python tools/gen_voice.py                       # everything missing
  .venv/bin/python tools/gen_voice.py --only yay_ --force   # redo some clips
  .venv/bin/python tools/gen_voice.py --lang ko --voice kid

Output: games/number-whales/audio/<lang>/<voice>/<key>.mp3
Only the game phrases below are sent to the TTS service.
"""
import argparse
import asyncio
import os
import sys
from pathlib import Path

import edge_tts

OUT = Path(__file__).resolve().parent.parent / "games" / "number-whales" / "audio"

# (lang, voice) -> edge-tts voice settings
VOICES = {
    ("ko", "uncle"): dict(voice="ko-KR-InJoonNeural", rate="+6%", pitch="+12Hz"),
    ("ko", "kid"): dict(voice="ko-KR-SunHiNeural", rate="+2%", pitch="+45Hz"),
    ("en", "uncle"): dict(voice="en-US-RogerNeural", rate="+0%", pitch="+12Hz"),
    ("en", "kid"): dict(voice="en-US-AnaNeural", rate="-4%", pitch="+0Hz"),
}

# ---------------------------------------------------------------- Korean
DIGITS = ["영", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"]


def ko(n):
    if n == 100:
        return "백"
    if n < 10:
        return DIGITS[n]
    t, o = divmod(n, 10)
    return (DIGITS[t] if t > 1 else "") + "십" + (DIGITS[o] if o else "")


def josa(word, with_final, without_final):
    """Attach the particle that fits the word's last syllable."""
    has_final = (ord(word[-1]) - 0xAC00) % 28 != 0
    return word + (with_final if has_final else without_final)


def topic(n):
    return josa(ko(n), "은", "는")


def ko_phrases():
    p = {f"num_{n}": f"{ko(n)}!" for n in range(101)}
    for a in range(1, 11):
        for b in range(1, 11):
            p[f"add_{a}_{b}"] = f"{ko(a)} 더하기 {topic(b)}~ {ko(a + b)}!"
            p[f"mul_{a}_{b}"] = f"{ko(a)} 곱하기 {topic(b)}~ {ko(a * b)}!"
            if a >= b:
                tail = f"{ko(a - b)}!" if a > b else "영! 아무도 없네!"
                p[f"sub_{a}_{b}"] = f"{ko(a)} 빼기 {topic(b)}~ {tail}"
                q, r = divmod(a, b)
                rest = f" 그리고 {josa(ko(r), '이', '가')} 남아요!" if r else ""
                p[f"div_{a}_{b}"] = f"{ko(a)} 나누기 {topic(b)}~ {ko(q)}!{rest}"
            if a <= b and a + b <= 10:
                p[f"answer_{a}_{b}"] = (
                    f"아이코, 시간이 다 됐네! {ko(a)}하고 {josa(ko(b), '을', '를')} "
                    f"합쳤어야 됐어요~ 그러면, {ko(a + b)}!"
                )
    for n in range(2, 11):
        p[f"goal_{n}"] = f"바구니에 친구들을 담아서, {josa(ko(n), '을', '를')} 만들어 볼까요?"
    p.update(
        title="숫자고래 친구들! 같이 놀자!",
        mode_basket="바구니 놀이!",
        mode_free="합체 놀이! 친구를 끌어다가 친구한테 콩!",
        mode_calc="계산 놀이! 양쪽에 친구를 하나씩 놓아 봐요!",
        yay_1="우와! 정말 잘했어요!",
        yay_2="딩동댕! 최고예요!",
        yay_3="야호! 해냈다, 해냈어!",
        yay_4="짝짝짝! 진짜 멋져요!",
        over="어이쿠, 너무 많아요! 친구를 하나 꺼내 볼까요?",
        hurry="조금만 더! 서둘러요!",
        swap="큰 친구가 먼저 갈게요! 자리 바꾸기!",
        toobig="우와, 너무 커서 합칠 수가 없어요!",
        op_add="더하기!",
        op_sub="빼기!",
        op_mul="곱하기!",
        op_div="나누기!",
        hello="안녕! 이제 한국말로 놀자!",
    )
    return p


# --------------------------------------------------------------- English
EN = ("zero one two three four five six seven eight nine ten eleven twelve thirteen "
      "fourteen fifteen sixteen seventeen eighteen nineteen").split()
EN_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def en(n):
    if n == 100:
        return "one hundred"
    if n < 20:
        return EN[n]
    t, o = divmod(n, 10)
    return EN_TENS[t] + (f"-{EN[o]}" if o else "")


def en_phrases():
    c = lambda n: en(n).capitalize()
    p = {f"num_{n}": f"{c(n)}!" for n in range(101)}
    for a in range(1, 11):
        for b in range(1, 11):
            p[f"add_{a}_{b}"] = f"{c(a)} plus {en(b)} is... {en(a + b)}!"
            p[f"mul_{a}_{b}"] = f"{c(a)} times {en(b)} is... {en(a * b)}!"
            if a >= b:
                tail = f"{en(a - b)}!" if a > b else "zero! Nobody's left!"
                p[f"sub_{a}_{b}"] = f"{c(a)} minus {en(b)} is... {tail}"
                q, r = divmod(a, b)
                rest = f" And {en(r)} left over!" if r else ""
                p[f"div_{a}_{b}"] = f"{c(a)} divided by {en(b)} is... {en(q)}!{rest}"
            if a <= b and a + b <= 10:
                p[f"answer_{a}_{b}"] = (
                    f"Uh-oh, time's up! We needed {en(a)} and {en(b)} together. "
                    f"That makes... {en(a + b)}!"
                )
    for n in range(2, 11):
        p[f"goal_{n}"] = f"Put some friends in the basket. Can you make {en(n)}?"
    p.update(
        title="Number Whales! Let's play together!",
        mode_basket="Basket game!",
        mode_free="Squish game! Drag a friend onto another friend. Boop!",
        mode_calc="Math game! Put one friend on each side!",
        yay_1="Wow! Great job!",
        yay_2="Ding ding ding! You're the best!",
        yay_3="Yay! You did it!",
        yay_4="Hooray! That was awesome!",
        over="Whoopsie, that's too many! Can you take one friend out?",
        hurry="Almost there! Hurry, hurry!",
        swap="The bigger friend goes first! Let's switch places!",
        toobig="Whoa, that's too big to squish together!",
        op_add="Plus!",
        op_sub="Minus!",
        op_mul="Times!",
        op_div="Divided by!",
        hello="Hi! Let's play in English!",
    )
    return p


VOICE_HI = {
    ("ko", "uncle"): "안녕! 나는 장난꾸러기 아저씨야! 나랑 놀자!",
    ("ko", "kid"): "안녕! 나는 꼬마 친구야! 나랑 놀자!",
    ("en", "uncle"): "Hey there! I'm your silly uncle! Let's play!",
    ("en", "kid"): "Hi! I'm your little buddy! Let's play!",
}


def phrases(lang, voice):
    return {**(ko_phrases() if lang == "ko" else en_phrases()), "voice_hi": VOICE_HI[lang, voice]}


def tweak(lang, voice, key, text, cfg):
    """InJoon rushes one-syllable numbers (0.1 s for "오!"), so slow those down."""
    if (lang, voice) == ("ko", "uncle") and key in {f"num_{n}" for n in (*range(11), 100)}:
        cfg = {**cfg, "rate": "-30%"}
        if key == "num_2":
            cfg["rate"] = "-45%"
        if key == "num_5":  # "." is held longer than "!" here
            text = "오."
    return text, cfg


async def synth(text, cfg, path, tries=5):
    # The voices skip "~" with no pause; a comma gives the drawn-out "삼은~ (beat) 사!".
    text = text.replace("~", ",")
    tmp = path.with_suffix(".part")
    for i in range(tries):
        try:
            await asyncio.wait_for(edge_tts.Communicate(text, **cfg).save(str(tmp)), 40)
            if tmp.stat().st_size < 1000:
                raise RuntimeError("suspiciously small clip")
            os.replace(tmp, path)
            return True
        except Exception as e:  # network hiccup / throttling: back off and retry
            tmp.unlink(missing_ok=True)
            err = e
            if i < tries - 1:
                await asyncio.sleep(1.5 * 2**i)
    print(f"FAILED {path}: {err!r}", file=sys.stderr)
    return False


async def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--force", action="store_true", help="regenerate existing clips")
    ap.add_argument("--only", default="", metavar="PREFIX", help="only keys with this prefix")
    ap.add_argument("--lang", choices=["ko", "en"])
    ap.add_argument("--voice", choices=["uncle", "kid"])
    ap.add_argument("--jobs", type=int, default=8)
    ap.add_argument("--list", action="store_true", help="print the phrases, generate nothing")
    args = ap.parse_args()

    todo = []
    for (lang, voice), cfg in VOICES.items():
        if (args.lang and lang != args.lang) or (args.voice and voice != args.voice):
            continue
        folder = OUT / lang / voice
        for key, text in phrases(lang, voice).items():
            if not key.startswith(args.only):
                continue
            if args.list:
                print(f"{lang}/{voice}/{key}\t{text}")
                continue
            folder.mkdir(parents=True, exist_ok=True)
            path = folder / f"{key}.mp3"
            if args.force or not path.exists() or path.stat().st_size == 0:
                todo.append((*tweak(lang, voice, key, text, cfg), path))
    if args.list:
        return 0

    print(f"{len(todo)} clips to generate", flush=True)
    sem, done = asyncio.Semaphore(args.jobs), 0

    async def job(item):
        nonlocal done
        async with sem:
            ok = await synth(*item)
        done += 1
        if done % 100 == 0:
            print(f"  {done}/{len(todo)}", flush=True)
        return ok

    results = await asyncio.gather(*(job(t) for t in todo))
    failed = results.count(False)
    print(f"done: {len(results) - failed} ok, {failed} failed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
