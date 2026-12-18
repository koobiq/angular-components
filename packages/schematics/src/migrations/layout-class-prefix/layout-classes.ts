export const layoutClasses = new Set([
    'layout',
    'layout-row',
    'layout-column',
    'layout-fill',
    'layout-wrap',
    'layout-nowrap',
    'layout-margin',
    'flex',
    'flex-grow',
    'flex-initial',
    'flex-auto',
    'flex-none',
    'flex-no-shrink',
    'flex-no-grow',
    'flex-order',
    'layout-align'
]);

for (const main of ['start', 'center', 'end', 'space-between', 'space-around']) {
    layoutClasses.add(`layout-align-${main}`);
    for (const cross of ['start', 'center', 'end', 'stretch']) layoutClasses.add(`layout-align-${main}-${cross}`);
}

for (let i = -20; i <= 20; i++) layoutClasses.add(`flex-order-${i}`);

for (const size of [...Array.from({ length: 21 }, (_, i) => i * 5), 33, 66]) {
    layoutClasses.add(`flex-${size}`);

    if (size < 100) {
        layoutClasses.add(`offset-${size}`);
        layoutClasses.add(`flex-offset-${size}`);
    }
}

for (const property of ['margin', 'padding', 'gap']) {
    for (const size of ['3xs', 'xxs', 'xs', 's', 'm', 'l', 'xl', 'xxl', '3xl', '4xl', '5xl', '6xl', '7xl']) {
        for (const side of ['', 'top-', 'right-', 'bottom-', 'left-', 'horizontal-', 'vertical-']) {
            layoutClasses.add(`layout-${property}-${side}${size}`);
        }
    }

    for (const side of ['top', 'right', 'bottom', 'left']) layoutClasses.add(`layout-${property}-no-${side}`);
}
