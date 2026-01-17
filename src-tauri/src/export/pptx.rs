use std::path::Path;

use crate::export::sidecar::{run_editable_export, run_image_export};

pub fn export_from_images(
    html_path: &str,
    selector: &str,
    output_path: Option<&str>,
) -> anyhow::Result<String> {
    let out = output_path
        .map(|path| path.to_string())
        .unwrap_or_else(|| Path::new(html_path).with_extension("pptx").to_string_lossy().to_string());

    run_image_export(html_path, selector, &out)?;

    Ok(out)
}

pub fn export_from_layout(
    html_path: &str,
    selector: &str,
    output_path: Option<&str>,
) -> anyhow::Result<String> {
    let out = output_path
        .map(|path| path.to_string())
        .unwrap_or_else(|| Path::new(html_path).with_extension("pptx").to_string_lossy().to_string());

    run_editable_export(html_path, selector, &out)?;

    Ok(out)
}
