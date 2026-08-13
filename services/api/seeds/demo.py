"""One-command showcase seed: inventory, telemetry, registrations.

**Safe by default** — never truncates existing inventory or telemetry.
Destructive reset requires an explicit ``--wipe`` flag (or ``DEMO_SEED_WIPE=1``).

Usage (from repo root)::

    npm run demo:seed          # fill gaps only
    npm run demo:seed:wipe     # EXPLICIT wipe + reseed (destructive)

Or::

    cd services/api && uv run python -m seeds.demo
    cd services/api && uv run python -m seeds.demo --wipe
"""

from __future__ import annotations

import argparse
import os
import sys

import config


def _wipe_requested(argv: list[str] | None = None) -> bool:
    parser = argparse.ArgumentParser(add_help=True)
    parser.add_argument(
        "--wipe",
        action="store_true",
        help="DESTRUCTIVE: truncate inventory + telemetry, then reseed",
    )
    args, _unknown = parser.parse_known_args(argv)
    env_wipe = os.environ.get("DEMO_SEED_WIPE", "").strip().lower() in {
        "1",
        "true",
        "yes",
        "wipe",
    }
    return bool(args.wipe or env_wipe)


def main(argv: list[str] | None = None) -> int:
    if not config.DATABASE_URL:
        print(
            "DATABASE_URL is required. Set it in the root .env before seeding.",
            file=sys.stderr,
        )
        return 1

    wipe = _wipe_requested(argv)
    mode = "WIPE + RESEED (destructive)" if wipe else "safe fill (no truncate)"
    print(f"=== Brasaland demo seed ({mode}) ===")
    if wipe:
        print(
            "WARNING: inventory tables and telemetry_events will be truncated.",
            file=sys.stderr,
        )

    try:
        from seeds.inventory import reset_and_seed_inventory, seed_inventory_if_empty

        print("\n[1/3] Inventory catalogue / demo orders …")
        if wipe:
            ingredients, orders = reset_and_seed_inventory()
            print(
                f"Inventory reset complete: {ingredients} ingredient(s), "
                f"{orders} order row(s) seeded."
            )
        else:
            ingredients, orders = seed_inventory_if_empty()
            if ingredients == 0 and orders == 0:
                print(
                    "Inventory already present — skipped "
                    "(pass --wipe or use npm run demo:seed:wipe to replace)."
                )
            else:
                print(
                    f"Inventory seeded into empty catalogue: {ingredients} "
                    f"ingredient(s), {orders} order row(s)."
                )
    except Exception as exc:  # pragma: no cover - CLI path
        print(f"Inventory seed skipped/failed: {exc}", file=sys.stderr)

    try:
        from seeds.telemetry import reset_and_seed_telemetry, seed_telemetry_if_empty

        print("\n[2/3] Telemetry (ops + website public) …")
        if wipe:
            inserted = reset_and_seed_telemetry()
            print(f"Telemetry reset complete: inserted {inserted} row(s).")
        else:
            inserted = seed_telemetry_if_empty()
            if inserted == 0:
                print(
                    "Telemetry already present — skipped "
                    "(pass --wipe or use npm run demo:seed:wipe to replace)."
                )
            else:
                print(f"Telemetry seeded into empty table: inserted {inserted} row(s).")
    except Exception as exc:  # pragma: no cover - CLI path
        print(f"Telemetry seed failed: {exc}", file=sys.stderr)
        return 1

    try:
        from seeds.registrations import seed_demo_registrations

        print("\n[3/3] Brasa Points registrations …")
        created, skipped = seed_demo_registrations()
        print(f"Registrations: created={created} skipped={skipped}")
    except Exception as exc:  # pragma: no cover - CLI path
        print(f"Registrations seed failed: {exc}", file=sys.stderr)
        return 1

    print(
        "\nDemo seed ready. Open backoffice:"
        "\n  • Registration Analytics"
        "\n  • Website Analytics"
        "\n  • Operations Analytics"
        "\n  • Reporting (optional: Run pipeline after seed)"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
