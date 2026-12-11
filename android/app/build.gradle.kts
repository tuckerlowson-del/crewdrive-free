import org.gradle.api.GradleException
import org.gradle.api.tasks.Sync

plugins {
    id("com.android.application")
}

val repoRoot = rootProject.projectDir.parentFile
val roadroomWebFiles = listOf(
    "index.html",
    "app.mjs",
    "core.mjs",
    "map.mjs",
    "styles.css",
    "sw.js",
    "manifest.webmanifest",
    "icon.svg",
    "README.md"
)

// Keep one source of truth: the app packages the current web app from the repository root.
val syncRoadroomWebAssets = tasks.register<Sync>("syncRoadroomWebAssets") {
    inputs.files(roadroomWebFiles.map { repoRoot.resolve(it) })
    doFirst {
        val missing = roadroomWebFiles.filterNot { repoRoot.resolve(it).isFile }
        if (missing.isNotEmpty()) {
            throw GradleException("Missing Roadroom web source files at repository root: ${missing.joinToString()}")
        }
    }
    from(repoRoot) { include(roadroomWebFiles) }
    into(layout.buildDirectory.dir("generated/roadroomAssets/www"))
}

android {
    namespace = "app.roadroom"
    compileSdk = 35

    buildFeatures {
        buildConfig = true
    }

    defaultConfig {
        applicationId = "app.roadroom"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/roadroomAssets"))
}

tasks.named("preBuild").configure {
    dependsOn(syncRoadroomWebAssets)
}

dependencies {
    implementation("androidx.core:core:1.15.0")
    implementation("androidx.webkit:webkit:1.12.1")
    testImplementation("junit:junit:4.13.2")
}
