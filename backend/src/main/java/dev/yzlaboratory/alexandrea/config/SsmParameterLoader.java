package dev.yzlaboratory.alexandrea.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import software.amazon.awssdk.regions.Region;
import software.amazon.awssdk.services.ssm.SsmClient;
import software.amazon.awssdk.services.ssm.model.GetParametersByPathRequest;
import software.amazon.awssdk.services.ssm.model.GetParametersByPathResponse;
import software.amazon.awssdk.services.ssm.model.Parameter;

public final class SsmParameterLoader {

    private static final Logger LOG = LoggerFactory.getLogger(SsmParameterLoader.class);
    private static final String DEFAULT_PREFIX = "/alexandrea/prod";
    private static final String DEFAULT_REGION = "eu-central-1";
    private static final String PLACEHOLDER = "PLACEHOLDER-set-out-of-band";

    private SsmParameterLoader() {
    }

    public static void load() {
        String prefix = resolvePrefix();
        if (prefix == null) {
            return;
        }

        try (SsmClient client = SsmClient.builder().region(region()).build()) {
            String token = null;
            int loaded = 0;

            do {
                GetParametersByPathRequest.Builder request = GetParametersByPathRequest.builder()
                        .path(prefix)
                        .recursive(true)
                        .withDecryption(true);

                if (token != null) {
                    request.nextToken(token);
                }

                GetParametersByPathResponse response = client.getParametersByPath(request.build());

                for (Parameter parameter : response.parameters()) {
                    if (apply(prefix, parameter)) {
                        loaded++;
                    }
                }

                token = response.nextToken();
            } while (token != null && !token.isBlank());

            LOG.info("Loaded {} SSM parameters from {}", loaded, prefix);
        } catch (RuntimeException exception) {
            throw new IllegalStateException("Failed to load SSM parameters from " + prefix, exception);
        }
    }

    private static boolean apply(String prefix, Parameter parameter) {
        String name = parameter.name();
        String value = parameter.value();

        if (name == null || value == null) {
            return false;
        }

        if (value.equals(PLACEHOLDER)) {
            LOG.warn("Skipping placeholder SSM parameter {}", name);
            return false;
        }

        String relative = name.startsWith(prefix + "/") ? name.substring(prefix.length() + 1) : name;
        System.setProperty(relative, value);

        if (!relative.startsWith("alexandrea.")) {
            System.setProperty("alexandrea." + relative, value);
        }

        return true;
    }

    private static String resolvePrefix() {
        String configured = System.getenv("ALEXANDREA_SSM_PREFIX");
        if (configured != null && !configured.isBlank()) {
            return configured.replaceAll("/+$", "");
        }

        String profiles = System.getenv().getOrDefault("SPRING_PROFILES_ACTIVE", "");
        return profiles.contains("prod") ? DEFAULT_PREFIX : null;
    }

    private static Region region() {
        String configured = System.getenv("AWS_REGION");
        return Region.of(configured == null || configured.isBlank() ? DEFAULT_REGION : configured);
    }
}
