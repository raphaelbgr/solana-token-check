"""One free Solana token check with the Python standard library."""
import json
import sys
import urllib.request

mint = sys.argv[1] if len(sys.argv) > 1 else "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN"
request = urllib.request.Request(f"https://getrugshield.com/v1/trial/token-risk/{mint}",
                                 headers={"User-Agent": "solana-token-check/1.0.0 (python example)"})
with urllib.request.urlopen(request, timeout=45) as response:
    analysis = json.load(response)["analysis"]
for flag in analysis["flags"]:
    print(f"{flag['id']}: {flag['detail']}")
print("No flags does not mean safe." if not analysis["flags"] else f"{len(analysis['flags'])} flag(s)")
