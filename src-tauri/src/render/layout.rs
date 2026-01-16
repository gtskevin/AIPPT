#[derive(Debug, Default)]
pub struct Layout {
    pub texts: Vec<TextNode>,
}

#[derive(Debug)]
#[allow(dead_code)]
pub struct TextNode {
    pub text: String,
}

pub fn extract_layout(_path: &str, _selector: &str, _slide_index: usize) -> anyhow::Result<Layout> {
    Ok(Layout {
        texts: vec![TextNode {
            text: "stub".to_string(),
        }],
    })
}
