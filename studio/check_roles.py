"""Check the studio's project-scoped agent definitions with Python 3.11+."""
from pathlib import Path
import re
import tomllib

ROOT = Path(__file__).resolve().parents[1]
CODEX = ROOT / ".codex"
HEADS = {
    "art_animation", "gameplay_design", "engineering", "narrative",
    "level_design", "ux_audio", "quality_assurance", "build_release",
}


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def check():
    config = tomllib.loads((CODEX / "config.toml").read_text())["agents"]
    require(config["enabled"] is True, "Delegation is disabled")
    require(1 <= config["max_concurrent_threads_per_session"] <= 4, "Check capacity")
    doc = (ROOT / "studio" / "OPERATIONS.md").read_text()
    rows = [re.findall(r"`([a-z_]+)`", line) for line in doc.splitlines()
            if line.startswith("| ") and "(`" in line]
    require(len(rows) == len(HEADS) and all(len(row) == 3 for row in rows),
            "Each department needs a head and two specialists")
    require({row[0] for row in rows} == HEADS, "Department head mismatch")
    ids = [role for row in rows for role in row]
    require(len(set(ids)) == len(ids), "Duplicate role or reporting line")
    files = {p.stem: p for p in (CODEX / "agents").glob("*.toml")}
    require(set(files) == set(ids), f"Roster differs from files: {set(files) ^ set(ids)}")
    instructions = {}
    for role, path in files.items():
        data = tomllib.loads(path.read_text())
        require(data.get("name") == role, f"{role} name mismatch")
        require(set(data) == {"name", "description", "developer_instructions"},
                f"{role} must inherit session settings")
        require(all(isinstance(v, str) and v.strip() for v in data.values()),
                f"{role} needs nonempty text fields")
        instructions[role] = data["developer_instructions"]
    for head, first, second in rows:
        for member in (first, second):
            require(f"- {member} (" in instructions[head], f"{head} missing {member}")
            require(f"department head is {head} (" in instructions[member],
                    f"{member} must report to {head}")
            require("Do not delegate further." in instructions[member],
                    f"{member} needs a delegation boundary")
        require("GO or NO-GO" in instructions[head], f"{head} missing readiness report")
    print(f"Verified {len(HEADS)} heads, {len(ids) - len(HEADS)} specialists and their reporting lines.")


if __name__ == "__main__":
    check()
