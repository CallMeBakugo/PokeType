package app.poketype;

public enum Type {
    BUG("Bug", 0xffB6CF69, R.drawable.type_bug),
    DARK("Dark", 0xffBDB0BC, R.drawable.type_dark),
    DRAGON("Dragon", 0xffC2A4FA, R.drawable.type_dragon),
    ELECTRIC("Electric", 0xffF8D36E, R.drawable.type_electric),
    FAIRY("Fairy", 0xffF2AED0, R.drawable.type_fairy),
    FIGHTING("Fighting", 0xffF2A493, R.drawable.type_fighting),
    FIRE("Fire", 0xffFFAB7C, R.drawable.type_fire),
    FLYING("Flying", 0xffB9C3FA, R.drawable.type_flying),
    GHOST("Ghost", 0xffBAACF1, R.drawable.type_ghost),
    GRASS("Grass", 0xffA7D681, R.drawable.type_grass),
    GROUND("Ground", 0xffE3BC88, R.drawable.type_ground),
    ICE("Ice", 0xffA2DAD9, R.drawable.type_ice),
    NORMAL("Normal", 0xffCABFBA, R.drawable.type_normal),
    POISON("Poison", 0xffD8A3E7, R.drawable.type_poison),
    PSYCHIC("Psychic", 0xffFDA5BD, R.drawable.type_psychic),
    ROCK("Rock", 0xffD7C987, R.drawable.type_rock),
    STEEL("Steel", 0xffA5CBD7, R.drawable.type_steel),
    WATER("Water", 0xff9EC9FB, R.drawable.type_water);

    public final String label;
    public final int color;
    public final int icon;

    Type(String label, int color, int icon) {
        this.label = label;
        this.color = color;
        this.icon = icon;
    }
}
