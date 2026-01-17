use std::path::{Path, PathBuf};
use std::process::Command;
use std::time::SystemTime;

fn run_export(
    html_path: &str,
    selector: &str,
    output_path: &str,
    mode: &str,
) -> anyhow::Result<()> {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let root_dir = manifest_dir
        .parent()
        .ok_or_else(|| anyhow::anyhow!("missing project root"))?;
    let sidecar_dir = root_dir.join("sidecar").join("pptx");
    let cli_path = sidecar_dir.join("dist").join("cli.js");
    let source_paths = [
        sidecar_dir.join("src").join("cli.ts"),
        sidecar_dir.join("src").join("render.ts"),
        sidecar_dir.join("src").join("pptx.ts"),
    ];

    if should_build_cli(&cli_path, &source_paths)? {
        let status = Command::new("npm")
            .current_dir(root_dir)
            .args(["run", "-s", "build", "--workspace", "sidecar/pptx"])
            .status()?;
        if !status.success() {
            return Err(anyhow::anyhow!("failed to build sidecar CLI"));
        }
    }

    let html_abs = Path::new(html_path).canonicalize().unwrap_or_else(|_| PathBuf::from(html_path));
    let output = Command::new("node")
        .current_dir(&sidecar_dir)
        .arg(&cli_path)
        .arg("--html")
        .arg(html_abs)
        .arg("--selector")
        .arg(selector)
        .arg("--mode")
        .arg(mode)
        .arg("--out")
        .arg(output_path)
        .output()?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(anyhow::anyhow!("sidecar failed: {}", stderr));
    }

    Ok(())
}

fn should_build_cli(cli_path: &Path, sources: &[PathBuf]) -> anyhow::Result<bool> {
    let cli_modified = match cli_path.metadata().and_then(|meta| meta.modified()) {
        Ok(modified) => modified,
        Err(_) => return Ok(true),
    };

    let newest_source = sources
        .iter()
        .filter_map(|path| path.metadata().ok().and_then(|meta| meta.modified().ok()))
        .max()
        .unwrap_or(SystemTime::UNIX_EPOCH);

    Ok(newest_source > cli_modified)
}

pub fn run_image_export(html_path: &str, selector: &str, output_path: &str) -> anyhow::Result<()> {
    run_export(html_path, selector, output_path, "image")
}

pub fn run_editable_export(
    html_path: &str,
    selector: &str,
    output_path: &str,
) -> anyhow::Result<()> {
    run_export(html_path, selector, output_path, "editable")
}

#[cfg(test)]
mod tests {
    use super::should_build_cli;
    use std::fs;
    use std::thread::sleep;
    use std::time::Duration;

    #[test]
    fn rebuilds_when_sources_newer_than_cli() {
        let temp_dir = std::env::temp_dir().join("aippt-sidecar-test");
        let _ = fs::remove_dir_all(&temp_dir);
        fs::create_dir_all(temp_dir.join("dist")).unwrap();
        fs::create_dir_all(temp_dir.join("src")).unwrap();

        let cli_path = temp_dir.join("dist").join("cli.js");
        let src_path = temp_dir.join("src").join("cli.ts");

        fs::write(&cli_path, "old").unwrap();
        sleep(Duration::from_millis(10));
        fs::write(&src_path, "new").unwrap();

        let should = should_build_cli(&cli_path, &[src_path]).unwrap();
        assert!(should);
    }
}
