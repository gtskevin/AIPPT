pub fn command_names() -> Vec<&'static str> {
    vec!["render_html", "export_pptx"]
}

#[cfg(test)]
mod tests {
    use super::command_names;

    #[test]
    fn commands_include_render_and_export() {
        let names = command_names();
        assert!(names.contains(&"render_html"));
        assert!(names.contains(&"export_pptx"));
    }
}
