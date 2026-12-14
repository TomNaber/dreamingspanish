package com.bodiug.dreamingspanish;

public class PlaybackRefreshRateTest {
    private static void expect(float expected, int fps, float baseline, float... alternatives) {
        float actual = PlaybackRefreshRate.choose(fps, baseline, alternatives);
        if (actual != expected) throw new AssertionError("Expected " + expected + ", got " + actual);
    }

    public static void main(String[] args) {
        expect(0, 0, 60, 50);
        expect(0, 24, 60);
        expect(0, 24, 60, 24, 50);
        expect(0, 30, 59.94f, 60);
        expect(0, 24, 120, 48);
        expect(50, 25, 60, 50, 100);
        expect(50, 50, 60, 50);
        expect(48, 24, 60, 50, 48);
        expect(119.88f, 24, 60, 119.88f);
    }
}
