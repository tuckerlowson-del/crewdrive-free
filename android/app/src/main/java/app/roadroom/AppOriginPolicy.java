package app.roadroom;

import java.net.URI;
import java.net.URISyntaxException;

/** Strict allowlist for the only origin permitted to request device location. */
final class AppOriginPolicy {
    static final String APP_ORIGIN = "https://appassets.androidplatform.net";

    private AppOriginPolicy() {}

    static boolean isTrusted(String origin) {
        if (origin == null) return false;
        try {
            URI uri = new URI(origin);
            return "https".equalsIgnoreCase(uri.getScheme())
                    && "appassets.androidplatform.net".equalsIgnoreCase(uri.getHost())
                    && (uri.getPort() == -1 || uri.getPort() == 443)
                    && uri.getRawUserInfo() == null;
        } catch (URISyntaxException exception) {
            return false;
        }
    }
}
