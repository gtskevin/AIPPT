use crate::export::pptx::{export_from_images, export_from_layout};

#[tauri::command]
pub fn export_pptx(
    html_path: String,
    selector: String,
    mode: String,
    output_path: Option<String>,
    prompt_template: Option<String>,
) -> Result<String, String> {
    export_pptx_impl(
        &html_path,
        &selector,
        &mode,
        output_path.as_deref(),
        prompt_template.as_deref(),
    )
    .map_err(|error| error.to_string())
}

pub fn command_names() -> Vec<&'static str> {
    vec!["render_html", "export_pptx"]
}

pub fn export_pptx_impl(
    html_path: &str,
    selector: &str,
    mode: &str,
    output_path: Option<&str>,
    prompt_template: Option<&str>,
) -> anyhow::Result<String> {
    if mode == "editable" {
        let _ = prompt_template;
        return export_from_layout(html_path, selector, output_path);
    }
    if mode != "image" {
        anyhow::bail!("unsupported mode: {}", mode);
    }

    export_from_images(html_path, selector, output_path)
}

#[cfg(test)]
mod tests {
    use super::{command_names, export_pptx_impl};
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
            "{}/../fixtures/basic-deck/index.html",
            env!("CARGO_MANIFEST_DIR")
        );
        let timestamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("time")
            .as_nanos();
        let out_path = std::env::temp_dir().join(format!("aippt-test-{}.pptx", timestamp));
        let out =
            export_pptx_impl(&path, ".slide", "image", Some(out_path.to_str().unwrap()), None)
                .unwrap();
        assert!(out.ends_with(".pptx"));
        assert!(fs::metadata(&out).is_ok());
    }

    #[test]
    fn editable_mode_returns_output_path() {
        let path = format!(
            "{}/../fixtures/basic-deck/index.html",
            env!("CARGO_MANIFEST_DIR")
        );
        let timestamp = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("time")
            .as_nanos();
        let out_path = std::env::temp_dir().join(format!("aippt-editable-{}.pptx", timestamp));
        let out = export_pptx_impl(
            &path,
            ".slide",
            "editable",
            Some(out_path.to_str().unwrap()),
            Some("prompt"),
        )
        .unwrap();
        assert!(out.ends_with(".pptx"));
    }
}
