package app.poketype;

import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.EnumSet;

public final class MatchupsTest {
    // PokéAPI's numeric type IDs differ from the app's alphabetical display order.
    private static final String[] IDS = ("NORMAL FIGHTING FLYING POISON GROUND ROCK BUG GHOST STEEL " +
            "FIRE WATER GRASS ELECTRIC PSYCHIC ICE DRAGON DARK FAIRY").split(" ");

    public static void main(String[] args) throws Exception {
        int[][] factors = new int[18][18];
        boolean[][] seen = new boolean[18][18];
        int cells = 0;
        for (String line : Files.readAllLines(Paths.get(args[0]))) {
            if (line.startsWith("damage_type_id")) continue;
            String[] fields = line.split(",");
            int move = Type.valueOf(IDS[Integer.parseInt(fields[0]) - 1]).ordinal();
            int target = Type.valueOf(IDS[Integer.parseInt(fields[1]) - 1]).ordinal();
            if (seen[move][target]) throw new AssertionError("Duplicate reference entry");
            seen[move][target] = true;
            factors[move][target] = Integer.parseInt(fields[2]);
            cells++;
        }
        if (cells != 324) throw new AssertionError("Incomplete reference chart");
        int count = 0;
        for (Type primary : Type.values()) {
            for (int other = -1; other < Type.values().length; other++) {
                Type secondary = other < 0 ? null : Type.values()[other];
                if (secondary != null && secondary.ordinal() <= primary.ordinal()) continue;
                EnumSet<Type> listed = EnumSet.noneOf(Type.class);
                for (int tier : new int[]{0,1,2,4,8,16}) {
                    for (Type move : Matchups.moves(primary, secondary, tier)) {
                        if (!listed.add(move)) throw new AssertionError("Move grouped twice");
                        int[] f = factors[move.ordinal()];
                        int expected = f[primary.ordinal()] * (secondary == null ? 100 : f[other]) / 2500;
                        if (tier != expected) throw new AssertionError(move + " vs " + primary + "/" + secondary);
                        int reverse = secondary == null ? Matchups.quarters(move, primary, primary)
                                : Matchups.quarters(move, secondary, primary);
                        if (reverse != expected) throw new AssertionError("Type order changed the result");
                        count++;
                    }
                }
                if (listed.size() != 18) throw new AssertionError("Missing move type");
            }
        }
        if (count != 3078) throw new AssertionError("Incomplete coverage");
        System.out.println("3,078 matchups passed across all 171 target typings.");
    }
}
