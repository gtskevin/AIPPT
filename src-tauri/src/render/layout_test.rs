use crate::render::layout::extract_layout;

#[test]
fn extracts_text_nodes() {
    let path = format!(
        "{}/../tests/fixtures/basic-deck/index.html",
        env!("CARGO_MANIFEST_DIR")
    );
    let layout = extract_layout(&path, ".slide", 1).unwrap();
    assert!(layout.texts.len() > 0);
}
