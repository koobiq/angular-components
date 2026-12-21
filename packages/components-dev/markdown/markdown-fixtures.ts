export const devTypographyArticle = `# Heading one

## Heading two

### Heading three

#### Heading four

##### Heading five

###### Heading six

Article text next to interface text. A [link](https://example.com) and **strong emphasis**.`;

const releaseIllustration =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAARgAAAAwCAIAAABFZPI0AAAAfUlEQVR42u3TMQ0AAAgEsffvDw8YYMcDrE2q4JJL9QBPkQCMBEYCIwFGAiOBkcBIgJHASGAkMBJgJDASGAmMBBgJjARGAiMBRgIjgZHASICRwEhgJMBIYCQwEhgJMBIYCYwERgKMBEYCI4GRACOBkcBIYCTASGAkMBIYCbhYwhaJRGRx5vwAAAAASUVORK5CYII=';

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

<figure><img alt="Release illustration" src="${releaseIllustration}"><figcaption>Review before publishing.</figcaption></figure>

![Another illustration](${releaseIllustration})
*Caption after an image.*

https://example.com/a-very-long-path-that-must-wrap-without-widening-the-article

\`a-long-inline-code-fragment-that-must-wrap-without-widening-the-article\``;
