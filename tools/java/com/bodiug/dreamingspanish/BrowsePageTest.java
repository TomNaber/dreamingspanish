package com.bodiug.dreamingspanish;

public final class BrowsePageTest {
    private static final String BASE = "https://app.dreaming.com/spanish/browse";

    private static void expect(String expected, String url) {
        String actual = BrowsePage.fromUrl(url);
        if (!java.util.Objects.equals(expected, actual)) {
            throw new AssertionError("Expected " + expected + ", got " + actual);
        }
    }

    public static void main(String[] args) {
        expect(BrowsePage.DEFAULT, BrowsePage.DEFAULT);
        expect(BASE, BASE);
        expect(BASE, BASE + "?#top");
        String filtered = BASE + "?sort=hard&level=1&level=2&dialect=ar&guide=one%2Ctwo"
                + "&topic=food&sound=other&hide-watched=false";
        expect(filtered, filtered + "&search=private#top");
        expect(filtered, BrowsePage.fromUrl(filtered));
        expect(BASE + "?sort=short", BASE + "?code=abc&sort=short&state=xyz");
        expect(null, null);
        expect(null, "https://other.invalid/spanish/browse?sort=easy");
        expect(null, BASE + "/other?sort=easy");
        expect(null, BASE + "?search=private");
        expect(null, "https://app.dreaming.com/spanish/watch?id=123");

        String site = "https://app.dreaming.com/spanish/";
        for (String section : new String[] {"library", "series", "progress"}) {
            if (!BrowsePage.canReturn(site + section + "?tab=1", filtered + "#top", filtered)
                    || BrowsePage.canReturn(site + section, filtered, BrowsePage.DEFAULT)
                    || BrowsePage.canReturn(site + section, filtered + "&search=test", filtered)) {
                throw new AssertionError("Unexpected history target for " + section);
            }
        }
        String video = site + "watch?id=123";
        if (!BrowsePage.canReturn(video, BASE + "?search=test", filtered)
                || BrowsePage.canReturn(video, BASE + "/wrong", filtered)
                || BrowsePage.canReturn(video, "https://other.invalid/spanish/browse", filtered)
                || BrowsePage.canReturn("https://other.invalid/spanish/library", filtered, filtered)
                || BrowsePage.canReturn(BASE, filtered, filtered)
                || BrowsePage.canReturn(site + "login", filtered, filtered)) {
            throw new AssertionError("Unexpected route for Back");
        }
    }
}
