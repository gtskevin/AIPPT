use std::path::Path;

pub fn export_from_images(html_path: &str, output_path: Option<&str>) -> anyhow::Result<String> {
    let out = output_path
        .map(|path| path.to_string())
        .unwrap_or_else(|| Path::new(html_path).with_extension("pptx").to_string_lossy().to_string());
    Ok(out)
}
