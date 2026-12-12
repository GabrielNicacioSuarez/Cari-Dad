package pe.cibertec.meteoro.similarity.repository;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ReportEmbeddingRepositoryTest {

    @Test
    void vectorIsConvertedToPostgresArrayLiteral() {
        assertEquals("{0.5,-1.25,1.0E-5}",
                ReportEmbeddingRepository.toPgArrayLiteral(new double[]{0.5, -1.25, 0.00001}));
    }
}
