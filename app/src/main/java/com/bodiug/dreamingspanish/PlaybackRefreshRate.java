package com.bodiug.dreamingspanish;

final class PlaybackRefreshRate {
    private PlaybackRefreshRate() {}

    // Preserve the default mode when it already presents whole video frames.
    // Avoid dropping the controls to film rates, and allow fractional NTSC rates.
    static float choose(int fps, float baseline, float[] seamlessRates) {
        if (fps <= 0 || matches(fps, baseline)) return 0;
        float best = 0;
        for (float rate : seamlessRates) {
            if (rate < 47.9f || !matches(fps, rate)) continue;
            if (best == 0 || Math.abs(rate - baseline) < Math.abs(best - baseline)) best = rate;
        }
        return best;
    }

    private static boolean matches(int fps, float rate) {
        return Math.abs(rate - Math.round(rate / fps) * fps) <= rate * 0.0015f;
    }
}
