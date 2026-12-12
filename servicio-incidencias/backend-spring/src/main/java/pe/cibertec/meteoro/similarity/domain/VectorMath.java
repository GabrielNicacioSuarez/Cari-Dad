package pe.cibertec.meteoro.similarity.domain;

public final class VectorMath {

    private VectorMath() {
    }

    /**
     * Similitud coseno entre dos vectores de la misma dimensión.
     * Devuelve un valor entre -1 y 1; 0 si alguno de los vectores es nulo.
     */
    public static double cosineSimilarity(double[] a, double[] b) {
        if (a == null || b == null || a.length == 0 || a.length != b.length) {
            throw new IllegalArgumentException("Los vectores deben tener la misma dimensión y no estar vacíos");
        }

        double dot = 0.0;
        double normA = 0.0;
        double normB = 0.0;
        for (int i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }

        if (normA == 0.0 || normB == 0.0) {
            return 0.0;
        }

        double similarity = dot / (Math.sqrt(normA) * Math.sqrt(normB));
        return Math.max(-1.0, Math.min(1.0, similarity));
    }
}
