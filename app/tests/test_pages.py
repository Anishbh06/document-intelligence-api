from app.services.pdf_service import chunk_pages


def test_chunks_carry_their_page_range():
    pages = ["a b c d", "e f g h", "i j"]
    text, chunks = chunk_pages(pages, chunk_size=4, overlap=1)
    assert text == "a b c d e f g h i j"
    assert chunks == [
        ("a b c d", 1, 1),
        ("d e f g", 1, 2),
        ("g h i j", 2, 3),
        ("j", 3, 3),
    ]


def test_blank_page_keeps_numbering():
    _, chunks = chunk_pages(["", "hello world"])
    assert chunks == [("hello world", 2, 2)]


def test_empty_pdf_gives_no_chunks():
    assert chunk_pages(["", ""]) == ("", [])
