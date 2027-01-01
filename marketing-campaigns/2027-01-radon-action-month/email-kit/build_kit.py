"""Rebuilds ../Silverhouse-Radon-Month-Kit.md, the one file you send to each market, from the files in this folder."""
import os
H = os.path.dirname(os.path.abspath(__file__))
read = lambda n: open(os.path.join(H, n), encoding="utf-8").read().strip("\n")
parts = [read("instructions.md")]
for n in ("config.json", "markets.json", "email-template.txt", "radon.py", "sender-template.gs", "daily-task.md"):
    parts.append(f"===== FILE: {n} =====\n{read(n)}\n===== END FILE: {n} =====")
open(os.path.join(H, "..", "Silverhouse-Radon-Month-Kit.md"), "w", encoding="utf-8").write("\n\n".join(parts) + "\n")
