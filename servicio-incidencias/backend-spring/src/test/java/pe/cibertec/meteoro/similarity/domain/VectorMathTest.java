package pe.cibertec.meteoro.similarity.domain;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class VectorMathTest {

    @Test
    void identicalVectorsHaveSimilarityOne() {
        double[] vector = {0.2, -0.5, 0.8};
        assertEquals(1.0, VectorMath.cosineSimilarity(vector, vector), 1e-9);
    }

    @Test
    void orthogonalVectorsHaveSimilarityZero() {
        assertEquals(0.0, VectorMath.cosineSimilarity(new double[]{1, 0}, new double[]{0, 1}), 1e-9);
    }

    @Test
    void oppositeVectorsHaveSimilarityMinusOne() {
        assertEquals(-1.0, VectorMath.cosineSimilarity(new double[]{1, 2}, new double[]{-1, -2}), 1e-9);
    }

    @Test
    void similarityDoesNotDependOnVectorLength() {
        assertEquals(1.0, VectorMath.cosineSimilarity(new double[]{1, 1}, new double[]{5, 5}), 1e-9);
    }

    @Test
    void zeroVectorReturnsZero() {
        assertEquals(0.0, VectorMath.cosineSimilarity(new double[]{0, 0}, new double[]{1, 1}), 1e-9);
    }

    @Test
    void differentDimensionsAreRejected() {
        assertThrows(IllegalArgumentException.class,
                () -> VectorMath.cosineSimilarity(new double[]{1, 2}, new double[]{1, 2, 3}));
    }
}
