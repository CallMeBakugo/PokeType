package app.poketype;

public enum Type {
    BUG("Bug", R.attr.ptTypeBug, R.drawable.type_bug),
    DARK("Dark", R.attr.ptTypeDark, R.drawable.type_dark),
    DRAGON("Dragon", R.attr.ptTypeDragon, R.drawable.type_dragon),
    ELECTRIC("Electric", R.attr.ptTypeElectric, R.drawable.type_electric),
    FAIRY("Fairy", R.attr.ptTypeFairy, R.drawable.type_fairy),
    FIGHTING("Fighting", R.attr.ptTypeFighting, R.drawable.type_fighting),
    FIRE("Fire", R.attr.ptTypeFire, R.drawable.type_fire),
    FLYING("Flying", R.attr.ptTypeFlying, R.drawable.type_flying),
    GHOST("Ghost", R.attr.ptTypeGhost, R.drawable.type_ghost),
    GRASS("Grass", R.attr.ptTypeGrass, R.drawable.type_grass),
    GROUND("Ground", R.attr.ptTypeGround, R.drawable.type_ground),
    ICE("Ice", R.attr.ptTypeIce, R.drawable.type_ice),
    NORMAL("Normal", R.attr.ptTypeNormal, R.drawable.type_normal),
    POISON("Poison", R.attr.ptTypePoison, R.drawable.type_poison),
    PSYCHIC("Psychic", R.attr.ptTypePsychic, R.drawable.type_psychic),
    ROCK("Rock", R.attr.ptTypeRock, R.drawable.type_rock),
    STEEL("Steel", R.attr.ptTypeSteel, R.drawable.type_steel),
    WATER("Water", R.attr.ptTypeWater, R.drawable.type_water);

    public final String label;
    public final int colorAttr;
    public final int icon;

    Type(String label, int colorAttr, int icon) {
        this.label = label;
        this.colorAttr = colorAttr;
        this.icon = icon;
    }
}
