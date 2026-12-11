package app.roadroom;

import org.junit.Test;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

public class AppOriginPolicyTest {
    @Test public void permitsOnlyTheSecurePackagedAppOrigin() {
        assertTrue(AppOriginPolicy.isTrusted("https://appassets.androidplatform.net"));
        assertTrue(AppOriginPolicy.isTrusted("https://APPASSETS.ANDROIDPLATFORM.NET:443"));
    }

    @Test public void rejectsInsecureLookalikeAndMalformedOrigins() {
        assertFalse(AppOriginPolicy.isTrusted("http://appassets.androidplatform.net"));
        assertFalse(AppOriginPolicy.isTrusted("https://appassets.androidplatform.net.evil.example"));
        assertFalse(AppOriginPolicy.isTrusted("https://evil.example/appassets.androidplatform.net"));
        assertFalse(AppOriginPolicy.isTrusted("https://user@appassets.androidplatform.net"));
        assertFalse(AppOriginPolicy.isTrusted("https://appassets.androidplatform.net:444"));
        assertFalse(AppOriginPolicy.isTrusted("not an origin"));
        assertFalse(AppOriginPolicy.isTrusted(null));
    }
}
