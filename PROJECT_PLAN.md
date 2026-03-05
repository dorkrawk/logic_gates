# Logic Gates

I want to build a web app (to be run locally, not needing an internet connection to function) that lets you play with logic gates.

## Technology
- Ruby / Sinatra for the web framework
- pick the right Javascript libraries for interactivity

## Layout
- On the left side there is a menu that lets you seledt and drag logic gates, inputs, and output tools onto the workspace
- The rest of the page is a workspace to connect logic gates, inputs, and outputs

## Components
These are the logic gates, etc that can be dragged from the tool plane on the right
- AND logic gate, takes 2 binary inputs, 1 binary output
- OR logic gate
- NOT logic gate
- XOR logic gate
- 1 digit binary input (you can type a 0 or 1) and has 1 binary output (plugs into the logic gate inputs)
- decimal input (you can type a number up to 15, has 4 binary outputs (representing a 4 digit binary number), each output can be connected to the input of a gate
- decimal display takes 4 binary inputs, outputs the decimal version of the 4 digit binary number 
- connector "wires" to connect inputs or outputs or logic gates

## Functionality
- Users should be able to drag as many gates as they want into the work space and connect them either by putting the intputs/outputs next to eachother or connecting by "wires"
- there should be a way to remove gates from the workspace
- there should be a way to clear the workspace

# Design
This is for kids. Make it fun and bright. Make the components easy to drag around.
