use crate::export::pptx::export_from_images;

pub fn command_names() -> Vec<&'static str> {
    vec!["render_html", "export_pptx"]
}

pub fn export_pptx(
    html_path: &str,
    selector: &str,
    mode: &str,
    output_path: Option<&str>,
) -> anyhow::Result<String> {
    if mode != "image" {
        anyhow::bail!("unsupported mode: {}", mode);
    }

    export_from_images(html_path, selector, output_path)
}

#[cfg(test)]
mod tests {
    use super::{command_names, export_pptx};
    use std::fs;
    use std::time::{SystemTime, UNIX_EPOCH};

    #[test]
    fn commands_include_render_and_export() {
        let names = command_names();
        assert!(names.contains(&"render_html"));
        assert!(names.contains(&"export_pptx"));
    }

    #[test]
    fn export_command_returns_output_path() {
        let path = format!(
            "{}/../tests/fixtures/basic-deck/index.html",
            env!("CARGO_MANIFEST_DIR")
        );
        let timestamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("time")
            .as_nanos();
        let out_path = std::env::temp_dir().join(format!("aippt-test-{}.pptx", timestamp));
        let out = export_pptx(&path, ".slide", "image", Some(out_path.to_str().unwrap())).unwrap();
        assert!(out.ends_with(".pptx"));
        assert!(fs::metadata(&out).is_ok());
    }
}
