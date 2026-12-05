package app.poketype;

import java.util.ArrayList;
import java.util.List;

public final class Matchups {
    // Official 18-type chart. Rows attack, columns defend, both in Type order.
    // Entries are measured in half-damage units so all calculations are exact.
    private static final byte[][] SINGLE = {
        {2, 4, 2, 2, 1, 1, 1, 1, 1, 4, 2, 2, 2, 1, 4, 2, 1, 2}, // Bug
        {2, 1, 2, 2, 1, 1, 2, 2, 4, 2, 2, 2, 2, 2, 4, 2, 2, 2}, // Dark
        {2, 2, 4, 2, 0, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 2}, // Dragon
        {2, 2, 1, 1, 2, 2, 2, 4, 2, 1, 0, 2, 2, 2, 2, 2, 2, 4}, // Electric
        {2, 4, 4, 2, 2, 4, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 1, 2}, // Fairy
        {1, 4, 2, 2, 1, 2, 2, 1, 0, 2, 2, 4, 4, 1, 1, 4, 4, 2}, // Fighting
        {4, 2, 1, 2, 2, 2, 1, 2, 2, 4, 2, 4, 2, 2, 2, 1, 4, 1}, // Fire
        {4, 2, 2, 1, 2, 4, 2, 2, 2, 4, 2, 2, 2, 2, 2, 1, 1, 2}, // Flying
        {2, 1, 2, 2, 2, 2, 2, 2, 4, 2, 2, 2, 0, 2, 4, 2, 2, 2}, // Ghost
        {1, 2, 1, 2, 2, 2, 1, 1, 2, 1, 4, 2, 2, 1, 2, 4, 1, 4}, // Grass
        {1, 2, 2, 4, 2, 2, 4, 0, 2, 1, 2, 2, 2, 4, 2, 4, 4, 2}, // Ground
        {2, 2, 4, 2, 2, 2, 1, 4, 2, 4, 4, 1, 2, 2, 2, 2, 1, 1}, // Ice
        {2, 2, 2, 2, 2, 2, 2, 2, 0, 2, 2, 2, 2, 2, 2, 1, 1, 2}, // Normal
        {2, 2, 2, 2, 4, 2, 2, 2, 1, 4, 1, 2, 2, 1, 2, 1, 0, 2}, // Poison
        {2, 0, 2, 2, 2, 4, 2, 2, 2, 2, 2, 2, 2, 4, 1, 2, 1, 2}, // Psychic
        {4, 2, 2, 2, 2, 1, 4, 4, 2, 2, 1, 4, 2, 2, 2, 2, 1, 2}, // Rock
        {2, 2, 2, 1, 4, 2, 1, 2, 2, 2, 2, 4, 2, 2, 2, 4, 1, 1}, // Steel
        {2, 2, 1, 2, 2, 2, 4, 2, 2, 1, 4, 2, 2, 2, 2, 4, 2, 1}, // Water
    };

    static final int[] STRONG = {16, 8};
    static final int[] WEAK = {0, 1, 2};
    static final int NEUTRAL = 4;

    public static int quarters(Type move, Type first, Type second) {
        int a = SINGLE[move.ordinal()][first.ordinal()];
        if (second == null || second == first) return a * 2;
        return a * SINGLE[move.ordinal()][second.ordinal()];
    }

    static List<Type> moves(Type first, Type second, int value) {
        List<Type> result = new ArrayList<>();
        for (Type move : Type.values()) {
            if (quarters(move, first, second) == value) result.add(move);
        }
        return result;
    }

    static String multiplier(int quarters) {
        switch (quarters) {
            case 0: return "0×";
            case 1: return "¼×";
            case 2: return "½×";
            case 4: return "1×";
            case 8: return "2×";
            case 16: return "4×";
            default: throw new IllegalArgumentException("Invalid type multiplier");
        }
    }

    private Matchups() {}
}
