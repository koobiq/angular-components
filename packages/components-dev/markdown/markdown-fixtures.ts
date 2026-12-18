export const devTypographyArticle = `# Heading one

## Heading two

### Heading three

#### Heading four

##### Heading five

###### Heading six

Article text next to interface text. A [link](https://example.com) and **strong emphasis**.`;

export const devBlockArticle = `# Release review

Read the draft and save it with <kbd class="kbq-markdown__hot-key-button">Ctrl</kbd>+<kbd class="kbq-markdown__hot-key-button">S</kbd>.

## Verification

### Before publishing

> Review the changes in the product.
>
> A second paragraph checks spacing inside the quote.

98. Check the names.
99. Review the content:

    - Read the first paragraph.
    - Check nested list spacing.

100. Publish the release.

~~~json
{"release": "21.3", "description": "a long line that must remain reachable without scrolling the whole article"}
~~~

| Package | Status | Description | Last column |
| --- | --- | --- | --- |
| components-experimental | Ready | Detailed-release-verification-with-a-long-unbroken-value | Reachable |

<figure><img alt="Release illustration" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='280' height='48'%3E%3Crect width='280' height='48' fill='%23d5e8f5'/%3E%3C/svg%3E"><figcaption>Review before publishing.</figcaption></figure>

![Another illustration](data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='280'%20height='48'%3E%3Crect%20width='280'%20height='48'%20fill='%23d5e8f5'/%3E%3C/svg%3E)
*Caption after an image.*

https://example.com/a-very-long-path-that-must-wrap-without-widening-the-article

\`a-long-inline-code-fragment-that-must-wrap-without-widening-the-article\``;
