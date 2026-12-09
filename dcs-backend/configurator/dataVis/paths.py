from pathlib import Path

DATA_MARTIN_DIR = (
    Path(__file__).resolve().parents[2] / "configuratorData" / "dataMartin"
)

DATAVIS_WACO_SHEET = "data"
ORIGINAL_UNCLEAN_DIR = DATA_MARTIN_DIR / "originalUncleanData"

WACO_WORKBOOK_BY_LOAD_MW: dict[int, str] = {
    1000: "Waco_1GW_live_CAPEX.xlsx",
    200: "Waco_200MW_live_CAPEX.xlsx",
}

# Texas 1 GW live CAPEX workbook keeps the rows on "1GW Plant data", not "data".
WACO_SHEET_BY_LOAD_MW: dict[int, str] = {
    1000: "1GW Plant data",
    200: DATAVIS_WACO_SHEET,
}

# Pre-built from Excel via scripts/build_martin_clean_csv.py
# (Annual Load Compliance (%) >= 97%).
WACO_CLEAN_CSV_BY_LOAD_MW: dict[int, str] = {
    200: "Waco_200MW_clean.csv",
    1000: "Waco_1000MW_clean.csv",
}

DEFAULT_WACO_LOAD_MW = 1000

BADGER_WORKBOOK_BY_LOAD_MW: dict[int, str] = {
    200: "Badger_Hollow_Creek_200MW_live_CAPEX.xlsx",
    1000: "Badger_Hollow_Creek_1GW_live_CAPEX.xlsx",
}

BADGER_CLEAN_CSV_BY_LOAD_MW: dict[int, str] = {
    200: "Badger_Hollow_Creek_200MW_clean.csv",
    1000: "Badger_Hollow_Creek_1000MW_clean.csv",
}

# 200 MW names kept for callers that still import the single-file constants.
BADGER_WORKBOOK = BADGER_WORKBOOK_BY_LOAD_MW[200]
BADGER_CLEAN_CSV = BADGER_CLEAN_CSV_BY_LOAD_MW[200]

MARTIN_STUDY_WACO = "waco"
MARTIN_STUDY_BADGER = "badger_hollow_creek"
MARTIN_STUDY_GARVIN = "garvin_mn"
MARTIN_STUDIES = frozenset({MARTIN_STUDY_WACO, MARTIN_STUDY_BADGER, MARTIN_STUDY_GARVIN})

GARVIN_WORKBOOK_FILENAME = "Garvin_MN_200MW_live_CAPEX_Fuel.xlsx"
GARVIN_SHEET = "200MW Plant data"
GARVIN_CLEAN_CSV_FILENAME = "Garvin_MN_200MW_clean.csv"

# Default workbook path — legacy imports
DATAVIS_WACO_XLSX = DATA_MARTIN_DIR / WACO_WORKBOOK_BY_LOAD_MW[DEFAULT_WACO_LOAD_MW]


def waco_workbook_path(load_mw: int) -> Path:
    name = WACO_WORKBOOK_BY_LOAD_MW.get(int(load_mw))
    if not name:
        raise ValueError(f"Unsupported Waco load tier: {load_mw} MW (expected 200 or 1000).")
    nested = ORIGINAL_UNCLEAN_DIR / name
    if nested.is_file():
        return nested
    return DATA_MARTIN_DIR / name


def waco_workbook_sheet(load_mw: int) -> str:
    tier = int(load_mw)
    if tier not in WACO_WORKBOOK_BY_LOAD_MW:
        raise ValueError(f"Unsupported Waco load tier: {load_mw} MW (expected 200 or 1000).")
    return WACO_SHEET_BY_LOAD_MW[tier]


def badger_workbook_path(load_mw: int = 200) -> Path:
    name = BADGER_WORKBOOK_BY_LOAD_MW.get(int(load_mw))
    if not name:
        raise ValueError(f"Unsupported Badger load tier: {load_mw} MW (expected 200 or 1000).")
    nested = ORIGINAL_UNCLEAN_DIR / name
    if nested.is_file():
        return nested
    return DATA_MARTIN_DIR / name


def badger_clean_csv_path(load_mw: int = 200) -> Path:
    name = BADGER_CLEAN_CSV_BY_LOAD_MW.get(int(load_mw))
    if not name:
        raise ValueError(f"Unsupported Badger load tier: {load_mw} MW (expected 200 or 1000).")
    return DATA_MARTIN_DIR / name


def badger_dataset_source(load_mw: int = 200) -> dict[str, str]:
    tier = int(load_mw)
    csv_path = badger_clean_csv_path(tier)
    if csv_path.is_file():
        return {
            "kind": "csv",
            "file": csv_path.name,
            "source_workbook": BADGER_WORKBOOK_BY_LOAD_MW[tier],
            "martin_study": MARTIN_STUDY_BADGER,
        }
    workbook = badger_workbook_path(tier)
    return {
        "kind": "xlsx",
        "file": workbook.name,
        "sheet": DATAVIS_WACO_SHEET,
        "martin_study": MARTIN_STUDY_BADGER,
    }


def garvin_workbook_path() -> Path:
    """Garvin, Minnesota 200 MW workbook. There is no 1 GW file for this site."""
    nested = ORIGINAL_UNCLEAN_DIR / GARVIN_WORKBOOK_FILENAME
    if nested.is_file():
        return nested
    return DATA_MARTIN_DIR / GARVIN_WORKBOOK_FILENAME


def garvin_clean_csv_path() -> Path:
    return DATA_MARTIN_DIR / GARVIN_CLEAN_CSV_FILENAME


def garvin_dataset_source() -> dict[str, str]:
    csv_path = garvin_clean_csv_path()
    if csv_path.is_file():
        return {
            "kind": "csv",
            "file": csv_path.name,
            "source_workbook": GARVIN_WORKBOOK_FILENAME,
            "martin_study": MARTIN_STUDY_GARVIN,
        }
    workbook = garvin_workbook_path()
    return {
        "kind": "xlsx",
        "file": workbook.name,
        "sheet": GARVIN_SHEET,
        "martin_study": MARTIN_STUDY_GARVIN,
    }


def dataset_source_for_study(study: str, load_mw: int | None = None) -> dict[str, str]:
    if study == MARTIN_STUDY_BADGER:
        return badger_dataset_source(load_mw if load_mw is not None else 200)
    if study == MARTIN_STUDY_GARVIN:
        return garvin_dataset_source()
    return waco_dataset_source(load_mw if load_mw is not None else DEFAULT_WACO_LOAD_MW)


def martin_study_from_state_id(state_id: object) -> str:
    key = str(state_id or "").lower()
    if key == "wisconsin":
        return MARTIN_STUDY_BADGER
    if key == "minnesota":
        return MARTIN_STUDY_GARVIN
    return MARTIN_STUDY_WACO


def scenario_context_for_badger(load_mw: int = 200) -> dict[str, object]:
    firm = int(load_mw) if int(load_mw) in (200, 1000) else 200
    return {
        "location": "Badger Hollow Creek, Wisconsin",
        "firm_load_mw": firm,
        "annual_load_gwh": firm * 8.76,
        "description": f"Charu DOE — Martin simulation results ({firm} MW firm load)",
        "martin_study": MARTIN_STUDY_BADGER,
    }


def scenario_context_for_garvin() -> dict[str, object]:
    return {
        "location": "Garvin, Minnesota",
        "firm_load_mw": 200,
        "annual_load_gwh": 200 * 8.76,
        "description": "Charu DOE — Martin simulation results (200 MW firm load)",
        "martin_study": MARTIN_STUDY_GARVIN,
    }


def scenario_context_for_study(study: str, load_mw: int) -> dict[str, object]:
    if study == MARTIN_STUDY_BADGER:
        return scenario_context_for_badger(load_mw)
    if study == MARTIN_STUDY_GARVIN:
        return scenario_context_for_garvin()
    return scenario_context_for_load(load_mw)


def waco_clean_csv_path(load_mw: int) -> Path:
    name = WACO_CLEAN_CSV_BY_LOAD_MW.get(int(load_mw))
    if not name:
        raise ValueError(f"Unsupported Waco load tier: {load_mw} MW (expected 200 or 1000).")
    return DATA_MARTIN_DIR / name


def waco_dataset_source(load_mw: int) -> dict[str, str]:
    """Describe the on-disk dataset the API loads (clean CSV when present)."""
    tier = int(load_mw)
    csv_path = waco_clean_csv_path(tier)
    if csv_path.is_file():
        return {
            "kind": "csv",
            "file": csv_path.name,
            "source_workbook": WACO_WORKBOOK_BY_LOAD_MW[tier],
            "martin_study": MARTIN_STUDY_WACO,
        }
    workbook = waco_workbook_path(tier)
    return {
        "kind": "xlsx",
        "file": workbook.name,
        "sheet": DATAVIS_WACO_SHEET,
        "martin_study": MARTIN_STUDY_WACO,
    }


def scenario_context_for_load(load_mw: int) -> dict[str, object]:
    firm = int(load_mw)
    return {
        "location": "Waco, Texas",
        "firm_load_mw": firm,
        "annual_load_gwh": firm * 8.76,
        "description": f"Charu DOE — Martin simulation results ({firm} MW firm load)",
        "martin_study": MARTIN_STUDY_WACO,
    }


SCENARIO_CONTEXT = scenario_context_for_load(DEFAULT_WACO_LOAD_MW)
