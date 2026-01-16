use std::path::{Path, PathBuf};
use std::process::Command;

pub fn run_image_export(html_path: &str, selector: &str, output_path: &str) -> anyhow::Result<()> {
    let manifest_dir = PathBuf::from(env!("CARGO_MANIFEST_DIR"));
    let root_dir = manifest_dir
        .parent()
        .ok_or_else(|| anyhow::anyhow!("missing project root"))?;
    let sidecar_dir = root_dir.join("sidecar").join("pptx");
    let cli_path = sidecar_dir.join("dist").join("cli.js");

    if !cli_path.exists() {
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
        .arg("--out")
        .arg(output_path)
        .output()?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(anyhow::anyhow!("sidecar failed: {}", stderr));
    }

    Ok(())
}
