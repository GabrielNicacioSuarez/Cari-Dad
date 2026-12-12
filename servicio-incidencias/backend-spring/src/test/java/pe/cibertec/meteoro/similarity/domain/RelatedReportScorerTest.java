package pe.cibertec.meteoro.similarity.domain;

import org.junit.jupiter.api.Test;
import pe.cibertec.meteoro.similarity.config.RelatedReportsProperties;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RelatedReportScorerTest {

    static RelatedReportsProperties defaults() {
        return new RelatedReportsProperties(1000, 72, 0.70, 0.60, 5, 300, 0.60, 0.25, 0.15);
    }

    private final RelatedReportScorer scorer = new RelatedReportScorer(defaults());

    @Test
    void sameTextSamePlaceSameTimeScoresOne() {
        Optional<Double> score = scorer.score(1.0, 0, 0);
        assertEquals(1.0, score.orElseThrow(), 1e-9);
    }

    @Test
    void combinesTheThreeSignalsWithConfiguredWeights() {
        // 0.60 * 0.90 + 0.25 * (1 - 500/1000) + 0.15 * (1 - 36/72) = 0.54 + 0.125 + 0.075
        Optional<Double> score = scorer.score(0.90, 500, 36);
        assertEquals(0.74, score.orElseThrow(), 1e-9);
    }

    @Test
    void lowTextSimilarityIsDiscardedEvenIfVeryClose() {
        assertTrue(scorer.score(0.50, 0, 0).isEmpty());
    }

    @Test
    void reportsOutsideRadiusOrTimeWindowAreDiscarded() {
        assertTrue(scorer.score(0.95, 1500, 1).isEmpty());
        assertTrue(scorer.score(0.95, 10, 100).isEmpty());
    }

    @Test
    void borderlineCandidateBelowMinScoreIsDiscarded() {
        // 0.60 * 0.71 + 0.25 * 0.02 + 0.15 * 0.0 ≈ 0.431 < 0.60
        assertTrue(scorer.score(0.71, 980, 72).isEmpty());
    }

    @Test
    void weightsMustAddUpToOne() {
        assertThrows(IllegalArgumentException.class,
                () -> new RelatedReportsProperties(1000, 72, 0.7, 0.6, 5, 300, 0.5, 0.5, 0.5));
    }
}
