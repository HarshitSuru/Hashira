import org.json.JSONObject;
import java.io.*;
import java.math.BigInteger;
import java.util.*;

public class Hashira {

    // Gaussian elimination to solve Ax = b
    public static double[] gaussianElimination(double[][] A, double[] b) {
        int n = A.length;
        for (int p = 0; p < n; p++) {
            // Find pivot row and swap
            int max = p;
            for (int i = p + 1; i < n; i++) {
                if (Math.abs(A[i][p]) > Math.abs(A[max][p])) {
                    max = i;
                }
            }
            double[] temp = A[p]; A[p] = A[max]; A[max] = temp;
            double t = b[p]; b[p] = b[max]; b[max] = t;

            // Eliminate below
            for (int i = p + 1; i < n; i++) {
                double alpha = A[i][p] / A[p][p];
                b[i] -= alpha * b[p];
                for (int j = p; j < n; j++) {
                    A[i][j] -= alpha * A[p][j];
                }
            }
        }

        // Back substitution
        double[] x = new double[n];
        for (int i = n - 1; i >= 0; i--) {
            double sum = 0.0;
            for (int j = i + 1; j < n; j++) {
                sum += A[i][j] * x[j];
            }
            x[i] = (b[i] - sum) / A[i][i];
        }
        return x;
    }

    public static void main(String[] args) throws Exception {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        StringBuilder sb = new StringBuilder();
        String line;
        while ((line = br.readLine()) != null) {
            sb.append(line);
        }

        JSONObject json = new JSONObject(sb.toString());
        JSONObject keys = json.getJSONObject("keys");
        int k = keys.getInt("k");

        // Collect first k points
        double[][] A = new double[k][k];
        double[] b = new double[k];

        int count = 0;
        for (String key : json.keySet()) {
            if (key.equals("keys")) continue;
            if (count >= k) break;

            JSONObject point = json.getJSONObject(key);
            int x = Integer.parseInt(key);
            int base = point.getInt("base");
            String valStr = point.get("value").toString();
            int y = new BigInteger(valStr, base).intValue();

            // Fill row for equation
            for (int j = 0; j < k; j++) {
                A[count][j] = Math.pow(x, k - j - 1);
            }
            b[count] = y;
            count++;
        }

        double[] coeffs = gaussianElimination(A, b);

        // Secret is constant term (last coefficient)
        System.out.println("Secret: " + Math.round(coeffs[coeffs.length - 1]));
    }
}
