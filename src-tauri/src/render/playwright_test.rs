use crate::render::playwright::count_slides;

#[test]
fn detects_slide_count() {
    let path = format!(
        "{}/../tests/fixtures/basic-deck/index.html",
        env!("CARGO_MANIFEST_DIR")
    );
    let count = count_slides(&path, ".slide").unwrap();
    assert_eq!(count, 3);
}
