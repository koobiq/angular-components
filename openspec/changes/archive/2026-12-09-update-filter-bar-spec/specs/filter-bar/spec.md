# filter-bar Specification Delta

## ADDED Requirements

### Requirement: Select-all counter

With `selectAllCounter` set on a `multiselect` or `multi-tree-select` pipe, the "select all" row SHALL show after its label a counter of the options "select all" would toggle: every option, or only the options the search lists while a query is entered; a tree counts leaves only. Locked values MUST NOT be counted. The counter needs `selectAll` and options, is absent by default, does not follow the selection, and the other pipe types SHALL ignore the flag.

#### Scenario: Flag absent

- **WHEN** a multi-select pipe has `selectAll` set and no `selectAllCounter`, and its panel is opened
- **THEN** the "select all" row has no counter

#### Scenario: Counting every option

- **WHEN** a multi-select pipe with `selectAll` and `selectAllCounter` has five options and its panel is opened
- **THEN** the "select all" row shows the counter "5" after its label

#### Scenario: Counting the search matches

- **WHEN** the user types "Option 1" into the search field and one of the five options matches
- **THEN** the counter shows "1"

#### Scenario: Search matching nothing

- **WHEN** the search query matches no option
- **THEN** the "select all" row is hidden, counter included

#### Scenario: Locked values

- **WHEN** a multi-select template has two of its five options in `lockedValues`
- **THEN** the counter shows "3"

#### Scenario: Selection does not change the counter

- **WHEN** the user selects or deselects options
- **THEN** the counter keeps showing the number of options "select all" would toggle

#### Scenario: Counter markup

- **WHEN** the counter is shown in either pipe
- **THEN** it is an element of class `kbq-pipe-select-all__counter` after the label of the row
- **AND** it carries no ARIA attribute of its own, so it is read as part of the row

### Requirement: Select-all counter in tree pipes

In a `multi-tree-select` pipe the select-all counter SHALL count leaves only, never branches, including the leaves of collapsed branches. A locked branch SHALL leave the leaves of its whole subtree out of the count. While a query is entered, the counter SHALL count the matching leaves the tree lists, and the branches listed above them MUST NOT be counted, although "select all" toggles them.

#### Scenario: Tree counts leaves only

- **WHEN** a multi-tree-select pipe with `selectAll` and `selectAllCounter` has ten leaves under several branches
- **THEN** the counter shows "10", and the branches are not counted

#### Scenario: Tree collapsed by default

- **WHEN** the same pipe has `defaultExpanded: false`, so the panel shows fewer than ten leaf rows
- **THEN** the counter still shows "10"

#### Scenario: Tree search

- **WHEN** the user types a query that three leaves match
- **THEN** the counter shows "3", and the branches listed above the matches are not counted

#### Scenario: Locked leaves and branches in a tree

- **WHEN** a multi-tree-select template locks one leaf
- **THEN** the counter is one lower than the number of leaves
- **AND** locking a branch, which locks its subtree, leaves the leaves of that subtree out of the counter

### Requirement: Tree pipes collapsed on open

The `tree-select` and `multi-tree-select` pipes SHALL expand every branch each time their panel opens, unless the pipe's `defaultExpanded` is `false`. Then the panel SHALL open with every branch collapsed except the ancestors of the nodes whose `value` is strictly equal to the pipe's value or to one of its entries. The flag defaults to `true`, a pipe added or restored from a template takes it from the template, and other pipe types MUST ignore it.

#### Scenario: Default

- **WHEN** the user opens a `tree-select` or `multi-tree-select` pipe without `defaultExpanded`
- **THEN** every branch is expanded

#### Scenario: Collapsed with a selected leaf

- **WHEN** a pipe with `defaultExpanded: false` holds the value of the "Operator" leaf under "Management and Configuration" and the user opens it
- **THEN** only "Management and Configuration" is expanded and "Knowledge Base" stays collapsed

#### Scenario: Nothing selected

- **WHEN** a pipe with `defaultExpanded: false` and the value `null` is opened
- **THEN** every branch is collapsed

#### Scenario: Value not in the tree

- **WHEN** a pipe with `defaultExpanded: false` holds a value that no node carries and the user opens it
- **THEN** every branch is collapsed

#### Scenario: Searching a collapsed tree

- **WHEN** the user opens a pipe with `defaultExpanded: false` and nothing selected, types "Admin" and then deletes the query
- **THEN** the branches above the matches are expanded during the search
- **AND** every branch is collapsed again once the query is deleted

### Requirement: Search in tree pipes

While a query is entered in the search field of a `tree-select` or `multi-tree-select` pipe, the tree SHALL list only the nodes whose `name` contains the query, or whose `caption` does unless a `TemplateRef` `valueTemplate` renders the nodes, each with its ancestors expanded. The query SHALL be matched as a whole, ignoring case but not diacritics, not word by word. A matching branch SHALL be listed without those of its children that do not match.

#### Scenario: Matching names

- **WHEN** the user types "Admin" into a `multi-tree-select` pipe whose branches "Management and Configuration", "MP 10" and "Knowledge Base" each hold an "Administrator", an "Operator" and a "User" leaf, next to a "No roles" leaf
- **THEN** only the three "Administrator" leaves and their three branches are listed, the branches expanded

#### Scenario: Matching a caption

- **WHEN** a tree pipe lists the branch "Events" (caption "category.events") with the leaves "Threat type" (caption "category.generic") and "Action", and the user types "category.generic"
- **THEN** only "Events" and "Threat type" are listed

#### Scenario: Caption under a custom template

- **WHEN** the same pipe renders its nodes with a `TemplateRef` `valueTemplate` and the user types "category.generic"
- **THEN** no node is listed

### Requirement: Tree search state

While a query is entered in a tree pipe, expanding or collapsing a branch MUST have no effect, and the "select all" node of a `multi-tree-select` pipe SHALL stay listed while any other node matches. The default node content SHALL highlight the text matching the query in the name and in the caption.

#### Scenario: Toggling a branch while searching

- **WHEN** a query is entered and the user activates the toggle of a listed branch
- **THEN** the branch stays expanded

#### Scenario: Highlighting a match

- **WHEN** the user types "category.generic" into a tree pipe that lists "Threat type" with the caption "category.generic"
- **THEN** "category.generic" is highlighted in the caption of "Threat type"

### Requirement: Ending a tree search

Erasing the text of a tree pipe's search field SHALL end the search and restore the earlier expansion, except after a query that matched nothing in a pipe opened with `defaultExpanded: false` and no branch expanded: the list stays empty, without `pipe.emptySearchResult`, until the panel closes. The cleaner, Escape in the field and every closing of the panel set the query to `null`, matched as the text "null": a name, or a caption no `valueTemplate` hides, containing it keeps the tree filtered.

#### Scenario: Deleting the query

- **WHEN** the user has searched for "Admin" in a pipe opened with every branch expanded and deletes the query
- **THEN** every node is listed again, with every branch expanded

#### Scenario: Emptying a query that matched nothing

- **WHEN** a tree pipe opened with `defaultExpanded: false` and nothing selected has the query "zzz" and the user erases its text
- **THEN** no node is listed and `pipe.emptySearchResult` is not shown
- **AND** the nodes are listed again once the panel is closed and reopened

#### Scenario: Cleared query matched as null

- **WHEN** a tree pipe without `selectAll` lists the root branch "Group nullable" and the user clears the query with the field's cleaner or Escape
- **THEN** only "Group nullable" stays listed
- **AND** after the panel is reopened the branch toggles stay inert

### Requirement: Search highlighting in select pipes

In an option of a `select` or `multiselect` pipe that shows a caption, every word of the search query SHALL be highlighted where it is found in the name and in the caption, ignoring case and folding diacritics. An option without a caption, or rendered by a `TemplateRef` `valueTemplate`, MUST show its content without highlighting.

#### Scenario: Highlighting a captioned option

- **WHEN** a select pipe lists "Threat type" with the caption "category.generic" and the user types "Threat generic"
- **THEN** "Threat" is highlighted in the name and "generic" in the caption

#### Scenario: Folded diacritics

- **WHEN** a select pipe lists "Café" with a caption and the user types "cafe"
- **THEN** "Café" is highlighted in the name

#### Scenario: Option without a caption

- **WHEN** a select pipe lists "Option 2" without a caption and the user types "Option"
- **THEN** "Option 2" is listed without highlighting

### Requirement: Multiline panel classes

`multilineOptions` SHALL add to the panel of a `select`, `multiselect`, `tree-select` or `multi-tree-select` pipe the class `kbq-pipe-select__panel_multiline`, `kbq-pipe-multiselect__panel_multiline`, `kbq-pipe-tree-select__panel_multiline` or `kbq-pipe-multi-tree-select__panel_multiline` respectively, whether or not a `valueTemplate` renders the options.

#### Scenario: Wrapping in a tree pipe

- **WHEN** a `multi-tree-select` template sets `multilineOptions: true`
- **THEN** its panel carries `kbq-pipe-multi-tree-select__panel_multiline` and long names and captions wrap

#### Scenario: Wrapping a custom template

- **WHEN** a `multi-tree-select` template sets both `multilineOptions: true` and a `valueTemplate`
- **THEN** its panel carries `kbq-pipe-multi-tree-select__panel_multiline`

### Requirement: Custom node template in tree pipes

Each branch and leaf of a `tree-select` or `multi-tree-select` pipe SHALL render a `TemplateRef` `valueTemplate` with the context `{ $implicit: <pipe component>, option: <the source node from the template's values>, search: <the search field's value> }` after the branch toggle and, in `multi-tree-select`, the checkbox. The "select all" node SHALL keep its built-in content, and a `multi-tree-select` panel SHALL carry the class `kbq-pipe-multi-tree-select__panel_custom-value`.

#### Scenario: Custom tree nodes

- **WHEN** a `multi-tree-select` template's `valueTemplate` renders `option.icon`, `option.name` and `option.count` from nodes that carry those fields, with `selectAll` set
- **THEN** the branch "Installed" shows its icon, its name and its count next to its toggle and checkbox, and each leaf shows its name and count next to its checkbox
- **AND** the "select all" node shows only its checkbox and label

#### Scenario: Query in the context

- **WHEN** a tree pipe's `valueTemplate` renders `search` and the user types "Threat"
- **THEN** every listed node, branches included, renders "Threat"
- **AND** `search` is `null` again once the panel closes

#### Scenario: The name drives search and the trigger

- **WHEN** a `multi-tree-select` `valueTemplate` renders a count of 789 that is in no node name, and the user types "789"
- **THEN** no node is listed
- **AND** when the user, without a query, checks "Version 4.3.0.269" and closes the panel, the trigger shows "Version 4.3.0.269"

#### Scenario: Template changed by later templates

- **WHEN** a later template with the same identity and without `values` sets a `valueTemplate`, and another one then omits it
- **THEN** the nodes already listed render with the template and the panel carries `kbq-pipe-multi-tree-select__panel_custom-value`
- **AND** after the second template they render the default content without that class

## MODIFIED Requirements

### Requirement: Pipe options follow the templates

A pipe SHALL take `values`, `valueTemplate`, `compareWith`, `lockedValues`, `panelMaxHeight`, `multilineOptions`, `noOptionsText` and the date limits from the `pipeTemplates` entry with its identity, and SHALL follow later changes to `pipeTemplates`. A later template without `values` SHALL keep the previous `values`, while the other options, `valueTemplate` included, SHALL take the new template's value, `undefined` included.

#### Scenario: Options supplied late

- **WHEN** a select pipe is rendered before its template's `values` arrive and the user opens it after they do
- **THEN** the panel lists the new options

#### Scenario: Option dropped by a later template

- **WHEN** a template that set `compareWith` is replaced by one without it
- **THEN** the pipe uses the default comparator again

#### Scenario: Later template without values

- **WHEN** a select template with `values` and a `valueTemplate` is replaced by one with neither
- **THEN** the pipe still lists the previous options
- **AND** it renders them with the default option content, not with the previous `valueTemplate`

### Requirement: Tree-select pipe

A `tree-select` pipe SHALL open a tree of the template `values`, with every branch expanded unless the pipe's `defaultExpanded` is `false` (see "Tree pipes collapsed on open"). Branch nodes MUST NOT be selectable. Choosing a leaf SHALL store the node's `value` as the pipe value, emit `onChangePipe`, close the panel and show the node's `name` on the trigger.

#### Scenario: Choosing a leaf

- **WHEN** the user opens a tree-select pipe and clicks a leaf
- **THEN** the value is that node's `value` and the panel closes

#### Scenario: Opening

- **WHEN** the user opens a tree-select pipe without `defaultExpanded`
- **THEN** every branch is expanded

### Requirement: Multi-tree-select pipe

A `multi-tree-select` pipe SHALL show a checkbox tree, expanded on open as "Tree pipes collapsed on open" describes, where checking a branch checks its subtree and a branch follows its children. The value SHALL be the array of selected node values. With `selectAll` set and options present, a first node labelled `pipe.selectAll` SHALL toggle every node, or every node the search lists, branches included. The trigger SHALL show one name or a count badge of selected nodes.

#### Scenario: Checking a branch

- **WHEN** the user checks a branch
- **THEN** the branch and every node under it are selected and `onChangePipe` emits the pipe

#### Scenario: Clearing without locked values

- **WHEN** a multi-tree-select pipe without locked values is cleared
- **THEN** its value is `null`

#### Scenario: Select all with a search query

- **WHEN** a search query is entered and the user activates the `pipe.selectAll` node
- **THEN** only the nodes the search lists are toggled, the branches above the matches included

#### Scenario: Opening

- **WHEN** the user opens a multi-tree-select pipe without `defaultExpanded`
- **THEN** every branch is expanded

### Requirement: Option captions and wrapping

An option of a `select` or `multiselect` pipe, and a branch or leaf of a `tree-select` or `multi-tree-select` pipe, with a `caption` SHALL show it as a second line under the name unless a `TemplateRef` `valueTemplate` renders the option. Without such a template, the trigger and type-ahead SHALL use the name alone. Both lines SHALL be truncated unless the template sets `multilineOptions`, which SHALL wrap them. A clipped option SHALL show a tooltip in `select` and `multiselect` pipes only.

#### Scenario: Captioned option chosen

- **WHEN** the user chooses an option with the caption "srv-01"
- **THEN** the panel showed the caption under the name and the trigger shows only the name

#### Scenario: Wrapping

- **WHEN** the template sets `multilineOptions: true` and an option is longer than the panel
- **THEN** its text wraps instead of being cut

#### Scenario: Captioned tree nodes

- **WHEN** a tree pipe lists the branch "Events" (caption "category.events") with the leaves "Threat type" (caption "category.generic") and "Action" (no caption)
- **THEN** "category.events" is shown under "Events", "category.generic" under "Threat type", and no second line under "Action"

#### Scenario: Captioned tree leaf chosen

- **WHEN** the user chooses "Threat type" in a `tree-select` or `multi-tree-select` pipe
- **THEN** the trigger shows "Threat type" without its caption

### Requirement: Custom option template

When a template's `valueTemplate` is a `TemplateRef`, each option of a `select` or `multiselect` pipe SHALL render it with the context `{ $implicit: <pipe component>, option: <option value> }`, and each tree node as "Custom node template in tree pipes" describes. The caption MUST NOT be shown or searched; the search matches the name. The trigger SHALL show the text the template renders in `select` and `multiselect`, and the name in tree pipes. Any other `valueTemplate` SHALL be ignored.

#### Scenario: Template with an icon

- **WHEN** the template's `valueTemplate` renders an icon and `option.name`
- **THEN** each option shows the icon and the name

#### Scenario: Trigger under a custom template

- **WHEN** a select template's `valueTemplate` renders "custom " before `option.name` and the user chooses "Threat type"
- **THEN** the trigger shows "custom Threat type"
