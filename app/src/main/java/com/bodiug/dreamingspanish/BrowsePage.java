package com.bodiug.dreamingspanish;

import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

final class BrowsePage {
    private static final String BASE = "https://app.dreaming.com/spanish/browse";
    static final String DEFAULT = BASE + "?sort=easy&hide-watched=true";
    private static final Set<String> FILTERS = new HashSet<>(Arrays.asList(
            "sort", "level", "dialect", "guide", "topic", "hide-watched",
            "sound", "duration", "difficulty", "min-duration", "max-duration",
            "min-difficulty", "max-difficulty"));

    private BrowsePage() {}

    // Returning within the site keeps its loaded modules and in-memory queries.
    // Only a video can return to an arbitrary Browse state (e.g. search results).
    static boolean canReturn(String current, String previous, String startPage) {
        if (current == null || previous == null) return false;
        String route = current.split("[?#]", 2)[0];
        String destination = previous.split("#", 2)[0];
        switch (route) {
            case "https://app.dreaming.com/spanish/watch":
                return destination.equals(BASE) || destination.startsWith(BASE + "?");
            case "https://app.dreaming.com/spanish/library":
            case "https://app.dreaming.com/spanish/series":
            case "https://app.dreaming.com/spanish/progress":
                return destination.equals(startPage);
            default:
                return false;
        }
    }

    // Keep repeated filters and their original encoding. Never persist search text,
    // fragments, unrelated parameters, or a destination outside the Browse page.
    static String fromUrl(String url) {
        if (url == null) return null;
        int hash = url.indexOf('#');
        if (hash >= 0) url = url.substring(0, hash);
        if (url.equals(BASE) || url.equals(BASE + "?")) return BASE;
        if (!url.startsWith(BASE + "?")) return null;
        StringBuilder page = new StringBuilder(BASE);
        for (String part : url.substring(BASE.length() + 1).split("&")) {
            int equals = part.indexOf('=');
            if (equals > 0 && FILTERS.contains(part.substring(0, equals))) {
                page.append(page.length() == BASE.length() ? '?' : '&').append(part);
            }
        }
        return page.length() == BASE.length() ? null : page.toString();
    }
}
