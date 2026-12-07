"""Extract version-specific facts from the upstream snapshots documented in the README."""
import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

source = Path(sys.argv[1])
def rows(name):
    with (source / (name + ".csv")).open(encoding="utf-8", newline="") as stream:
        yield from csv.DictReader(stream)

def ident(value):
    return re.sub(r"[^a-z0-9]", "", value.lower())

aliases = {"deoxysnormal":"deoxys", "wormadamplant":"wormadam", "giratinaaltered":"giratina",
           "shayminland":"shaymin", "mothimplant":"mothim", "cherrimovercast":"cherrim"}
pokemon = {int(row["id"]):row for row in rows("pokemon")}
species = {int(row["id"]):row for row in rows("pokemon_species")}
def move_id(name):
    key = ident(name)
    return {"vicegrip":"visegrip"}.get(key, key)

moves = {row["id"]:move_id(row["identifier"]) for row in rows("moves")}
abilities = {row["id"]:row["identifier"] for row in rows("abilities")}
ability_slots = defaultdict(dict)
for row in rows("pokemon_abilities"):
    ability_slots[int(row["pokemon_id"])][row["slot"]] = row["ability_id"]
past = defaultdict(list)
for row in rows("pokemon_abilities_past"):
    past[int(row["pokemon_id"])].append(row)
def abilities_at(number, gen):
    slots = ability_slots[number].copy()
    for row in sorted(past[number],key=lambda r:-int(r["generation_id"])):
        if int(row["generation_id"]) >= gen:
            slots[row["slot"]] = row["ability_id"]
    return [abilities[slots[key]] for key in sorted(slots) if slots[key] and (gen>3 or key!="3")]

# Both cartridges can trade locally. Include evolutions, breeding, in-game exchanges,
# gifts, fossils and roaming / ticket encounters. Unreleased Altering Cave distributions
# and evolutions that require a working clock are outside the Switch pair.
families = {species[n]["evolution_chain_id"] for n in [*range(1,151),175,243,244,245,249,250,386]}
wild = json.loads((source / "wild_encounters.json").read_text())
by_name = {ident(row["identifier"]):row for row in species.values()}
for group in wild["wild_encounter_groups"]:
    if not group["for_maps"]: continue
    for encounter in group["encounters"]:
        if "ALTERING_CAVE" in encounter["map"]: continue  # Only Zubat is accessible here.
        for table in encounter.values():
            if not isinstance(table,dict): continue
            for entry in table.get("mons",[]):
                name=ident(entry["species"].removeprefix("SPECIES_"))
                if name in by_name: families.add(by_name[name]["evolution_chain_id"])

tables = {"7":defaultdict(dict),"23":defaultdict(dict)}
method_codes={"1":"L","2":"E","3":"T","4":"M","6":"E","10":"F","13":"R"}
for row in rows("pokemon_moves"):
    group=row["version_group_id"]
    if group not in tables: continue
    table=tables[group][int(row["pokemon_id"])]
    method=method_codes[row["pokemon_move_method_id"]]
    code=method+row["level"] if method=="L" else method
    table.setdefault(moves[row["move_id"]],[]).append(code)
result={}
for group,gen,label in [("7",3,"frlg"),("23",8,"bdsp")]:
    out={}
    for number,direct in tables[group].items():
        info=pokemon[number]
        base=int(info["species_id"])
        key=ident(info["identifier"])
        key=aliases.get(key,key)
        pool={move:[str(gen)+code for code in codes] for move,codes in direct.items()}
        ancestor=species[base]["evolves_from_species_id"]
        while ancestor:
            for move in tables[group].get(int(ancestor),{}): pool.setdefault(move,[])
            ancestor=species[int(ancestor)]["evolves_from_species_id"]
        out[key]={"moves":pool,"abilities":abilities_at(number,gen)}
        if label=="frlg" and (species[base]["evolution_chain_id"] not in families or base in (196,197)):
            out[key]["opponentOnly"]=True
    result[label]=out
(source / "remakes.json").write_text(json.dumps(result,separators=(",",":")))
