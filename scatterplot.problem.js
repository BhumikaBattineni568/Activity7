function scatter_plot(data, ax, ay, scale_x, scale_y) {
    const margin = { top: 30, right: 30, bottom: 50, left: 50 };
    const width = 400 - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;

    // Append a new SVG for THIS plot instance
    const svg = d3.select("#plots-container")
        .append("svg")
        .attr("width", width + margin.left + margin.right)
        .attr("height", height + margin.top + margin.bottom)
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

    // Define Scales
    const x = d3.scaleLinear()
        .domain(d3.extent(data, d => +d[ax])).nice()
        .range([0, width]);

    const y = d3.scaleLinear()
        .domain(d3.extent(data, d => +d[ay])).nice()
        .range([height, 0]);

    // Draw Axes
    svg.append("g")
        .attr("transform", `translate(0,${height})`)
        .call(d3.axisBottom(x));

    svg.append("g")
        .call(d3.axisLeft(y));

    // Axis Labels
    svg.append("text")
        .attr("text-anchor", "middle")
        .attr("x", width / 2)
        .attr("y", height + 40)
        .text(ax);

    svg.append("text")
        .attr("text-anchor", "middle")
        .attr("transform", "rotate(-90)")
        .attr("x", -height / 2)
        .attr("y", -35)
        .text(ay);

    // Draw Circles
    const circles = svg.selectAll("circle")
        .data(data)
        .enter()
        .append("circle")
        .attr("class", "point") 
        .attr("cx", d => x(+d[ax]))
        .attr("cy", d => y(+d[ay]))
        .attr("r", 5)
        .attr("fill", "steelblue")
        .style("opacity", 0.7);

    // =================================================================
    // BRUSHING LOGIC
    // =================================================================

    // Define the brush
    const brush = d3.brush()
        .extent([[0, 0], [width, height]])
        .on("start brush end", brushed);

    // Add brush to SVG
    svg.append("g")
        .attr("class", "brush")
        .call(brush);

    // Brushing Event Handler
    function brushed(event) {
        // If the event source is not the user (programmatic clear), ignore to prevent loops
        if (!event.sourceEvent) return; 

        const selection = event.selection;

        // 1. Handle Deselection (Clicking empty space)
        if (!selection) {
            d3.selectAll(".point").classed("selected", false).classed("not-selected", false);
            d3.select("#selected-list").html("<li><i>Brush the plots to see details...</i></li>");
            return;
        }

        // 2. Clear brushes on OTHER plots (optional, makes UI cleaner)
        d3.selectAll(".brush").filter(function() { return this !== event.sourceEvent.target.parentNode; })
            .call(brush.move, null);

        // 3. Find selected data points
        const [[x0, y0], [x1, y1]] = selection;
        const selectedData = [];

        // Check local circles to see which data is selected
        circles.each(function(d) {
            const cx = x(+d[ax]);
            const cy = y(+d[ay]);
            // Check if the point is inside the brush box
            // Note: We use +d[ax] to ensure it's treated as a number
            const isInside = x0 <= cx && cx <= x1 && y0 <= cy && cy <= y1;
            if (isInside) {
                selectedData.push(d);
            }
        });

        // 4. Highlight points in BOTH plots (Linking)
        // We select ALL circles on the page and check if their data is in our selectedData array
        d3.selectAll(".point")
          .classed("selected", d => selectedData.includes(d))
          .classed("not-selected", d => !selectedData.includes(d) && selectedData.length > 0);

        // 5. Update the List
        updateList(selectedData);
    }
}

// Function to update the HTML list
function updateList(data) {
    const list = d3.select("#selected-list");
    list.selectAll("li").remove();

    if (data.length === 0) {
        list.html("<li><i>No cars selected</i></li>");
        return;
    }

    list.selectAll("li")
        .data(data)
        .enter()
        .append("li")
        // FIXED: Used 'd.HP' instead of 'd.Horsepower' to match CSV
        .text(d => `Model: ${d.Model} | HP: ${d.HP} | MPG: ${d.MPG} | Weight: ${d.Weight}`);
}

// Load Data and Create Two Plots
d3.csv("car_sample_data.csv").then(data => {
    console.log("Data loaded successfully:", data[0]); // Check console to verify columns
    
    // Plot 1: HP vs MPG
    // FIXED: Changed "Horsepower" to "HP"
    scatter_plot(data, "HP", "MPG", "linear", "linear");

    // Plot 2: HP vs Weight
    // FIXED: Changed "Horsepower" to "HP"
    scatter_plot(data, "HP", "Weight", "linear", "linear");
});